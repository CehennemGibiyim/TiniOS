import { asc, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { atlas } from "@/db/schema";
import { measure, type Measure } from "@/lib/analyse";
import { decodeAudio } from "@/lib/decode";
import { respond, UA } from "@/lib/external";
import { searchBand } from "@/lib/bands";
import { allowedMedia } from "@/lib/media-hosts";
import { body, ensureSeed, fail, sessionUserOf } from "@/lib/server";
import { inatSounds, soundingSpecies, taxonCard } from "@/lib/taxa";
import { ATLAS_GROUPS } from "@/lib/groups";

export const dynamic = "force-dynamic";

/** Veri kaynağını yormamak için bir günde işlenecek en çok tür */
const DAILY_LIMIT = 4000;

/** Ölçüm başlatmak pahalı dış çağrılar yapar; yalnızca girişli kullanıcılar tetikleyebilir. */
const oturumGerekli = async (req: Request) =>
  (await sessionUserOf(req).catch(() => null)) ? null : fail("Ölçüm başlatmak için giriş yapın.", 401);

/** Parametresiz: bütün atlas. ?group=3&page=1: o sayfadaki henüz işlenmemiş türler. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  await ensureSeed();
  const group = ATLAS_GROUPS.find((g) => g.id === Number(p.get("group")));
  if (!group) return Response.json({ rows: await db.select().from(atlas).orderBy(asc(atlas.peak)) });
  const reddet = await oturumGerekli(req);
  if (reddet) return reddet;
  const page = Math.min(200, Math.max(1, Number(p.get("page")) || 1));
  return respond(async () => {
    const s = await soundingSpecies(group.id, page);
    const ids = s.cards.map((c) => c.id);
    const done = ids.length ? await db.select({ id: atlas.taxonId }).from(atlas).where(inArray(atlas.taxonId, ids)) : [];
    const skip = new Set(done.map((d) => d.id));
    return { total: s.total, queue: ids.filter((id) => !skip.has(id)), more: page * 100 < s.total };
  });
}

/** Bir türün kayıtlarını indirir, ölçer ve atlasa yazar. */
export async function POST(req: Request) {
  const reddet = await oturumGerekli(req);
  if (reddet) return reddet;
  const input = await body(req);
  const id = Number(input.taxonId);
  const group = ATLAS_GROUPS.find((g) => g.id === Number(input.group));
  const page = Math.min(200, Math.max(1, Number(input.page) || 1));
  if (!Number.isInteger(id) || id < 1) return fail("Geçersiz tür.");
  await ensureSeed();
  const [old] = await db.select().from(atlas).where(eq(atlas.taxonId, id));
  if (old) return Response.json(old);
  const [today] = await db.select({ n: sql<number>`count(*)::int` }).from(atlas).where(gt(atlas.measuredAt, new Date(Date.now() - 86_400_000)));
  if ((today?.n ?? 0) >= DAILY_LIMIT) return Response.json({ error: "Bugünlük işleme sınırı doldu (4.000 tür). Veri kaynağını yormamak için yarın kaldığı yerden sürer.", daily: true }, { status: 503 });
  return respond(async () => {
    // ad ve fotoğraf çoğunlukla sıradaki listeden gelir; ayrıca istek gerekmez
    const listed = group ? (await soundingSpecies(group.id, page)).cards.find((c) => c.id === id) : undefined;
    const found = listed ?? (await taxonCard(id));
    const card = { latin: found.latin, name: found.name, iconic: found.iconic, thumb: found.thumb };
    let sounds = await inatSounds(id, true);
    if (!sounds.length) sounds = await inatSounds(id, false);
    const band = searchBand(found.ancestors);
    let best: { m: Measure; sound: (typeof sounds)[number] } | null = null;
    let tries = 0;
    // ultrases grupları için yalnızca WAV gerçek örnekleme hızını taşır
    for (const s of band.minRate ? sounds.filter((x) => /wav/.test(x.type)) : sounds) {
      if (tries >= 3) break;
      if (!/mpeg|mp3|wav/.test(s.type) || !allowedMedia(s.url)) continue;
      tries++;
      try {
        const r = await fetch(s.url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20000), cache: "no-store" });
        if (!r.ok || Number(r.headers.get("content-length") ?? 0) > 12_000_000) continue;
        const pcm = await decodeAudio(new Uint8Array(await r.arrayBuffer()));
        const m = pcm && pcm.sampleRate >= band.minRate ? measure(pcm, band.minHz, band.steady) : null;
        if (m && (!best || (m.sure && !best.m.sure))) best = { m, sound: s };
        if (m?.sure) break;
      } catch (e) {
        console.error("atlas", id, e);
      }
    }
    const row = {
      taxonId: id, ...card,
      status: best ? (best.m.sure ? ("olculdu" as const) : ("belirsiz" as const)) : ("acilamadi" as const),
      peak: best?.m.peak ?? null, low: best?.m.low ?? null, high: best?.m.high ?? null,
      sound: best ? { url: best.sound.url, credit: best.sound.credit, license: best.sound.license, page: best.sound.page } : null,
    };
    const [saved] = await db.insert(atlas).values(row).onConflictDoNothing().returning();
    return saved ?? row;
  });
}
