import { measure, type Measure } from "./analyse";
import { searchBand } from "./bands";
import { ATLAS_GROUPS } from "./groups";
import { allowedMedia } from "./media-hosts";
import type { WorldSound } from "./types";
import { YasamHatasi, getJson, inatSounds } from "./yasam-yerel";
import { yerelAnahtar, yerelOku } from "./mode";

/**
 * Frekans Atlası ölçümünün tarayıcıdan karşılığı.
 *
 * Sunuculu sürümde kayıtlar sunucuda indirilir, çözülür ve veritabanına
 * yazılır (src/app/api/atlas). Statik sürümde sunucu yoktur: tarayıcı sesi
 * iNaturalist'ten indirir, WebAudio ile çözer, aynı `measure()` ile ölçer ve
 * sonucu bu cihazın deposuna yazar. Gömülü tohum (atlas-seed.json) ile
 * birleştirilir; yerel ölçümler tohumu ezer. Paylaşılan veritabanı/günlük
 * sınır yoktur — ölçüm yalnızca bu cihazda ve bu tarayıcı sekmesi açıkken sürer.
 */

export type AtlasRow = {
  taxonId: number; latin: string; name: string | null; iconic: string | null; thumb: string | null;
  status: "olculdu" | "belirsiz" | "acilamadi";
  peak: number | null; low: number | null; high: number | null;
  sound: { url: string; credit: string; license: string; page: string } | null;
};

const I = "https://api.inaturalist.org/v1";
const OPEN = "cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa,cc-by-nd,cc-by-nc-nd";
const KEY = "tinios-atlas-olcumler"; // taban anahtar; hesap kapsamı mode.yerelAnahtar ile eklenir
export const ATLAS_OLCUM_BAZ = KEY;

type TxS = {
  id: number; name: string; rank?: string; preferred_common_name?: string; iconic_taxon_name?: string;
  ancestor_ids?: number[];
  ancestors?: { id: number }[];
  default_photo?: { square_url?: string; url?: string; license_code?: string | null } | null;
  taxon_photos?: { photo: { square_url?: string; url?: string; license_code?: string | null } }[];
};

const cap = (s?: string | null) => (s ? s.charAt(0).toLocaleUpperCase("tr") + s.slice(1) : null);

/* ---- Yerel ölçüm deposu ---- */
function yerelSatirlar(): AtlasRow[] {
  try {
    const v = JSON.parse(yerelOku(yerelAnahtar(KEY)) ?? "[]") as unknown;
    return Array.isArray(v) ? (v as AtlasRow[]).filter((r) => typeof r?.taxonId === "number") : [];
  } catch {
    return [];
  }
}
function yerelKaydet(row: AtlasRow): void {
  try {
    const list = [row, ...yerelSatirlar().filter((r) => r.taxonId !== row.taxonId)].slice(0, 5000);
    localStorage.setItem(yerelAnahtar(KEY), JSON.stringify(list));
  } catch {}
}
async function tohumSatirlari(): Promise<AtlasRow[]> {
  const mod = (await import("@/data/atlas-seed.json")) as unknown as { default: { rows: AtlasRow[] } };
  return mod.default.rows;
}

/** Gömülü tohum + bu cihazda ölçülmüş satırlar (yerel ölçüm tohumu ezer). */
export async function atlasSatirlariYerel(): Promise<AtlasRow[]> {
  const byId = new Map<number, AtlasRow>();
  for (const r of await tohumSatirlari()) byId.set(r.taxonId, r);
  for (const r of yerelSatirlar()) byId.set(r.taxonId, r);
  return [...byId.values()].sort((a, b) => (a.peak ?? Infinity) - (b.peak ?? Infinity));
}

/* ---- iNaturalist: sesi olan türler ve takson kartı (taxa.ts ile aynı uçlar) ---- */
type Kart = { id: number; latin: string; name: string | null; iconic: string | null; thumb: string | null; ancestors: number[] };

export async function sesliTurlerYerel(group: number, page: number): Promise<{ total: number; cards: Kart[] }> {
  const lite = (t: TxS): Kart => ({
    id: t.id, latin: t.name, name: cap(t.preferred_common_name), iconic: t.iconic_taxon_name ?? null,
    thumb: t.default_photo?.license_code ? (t.default_photo.square_url ?? null) : null,
    ancestors: t.ancestor_ids ?? (t.ancestors ?? []).map((a) => a.id),
  });
  const d = await getJson<{ total_results: number; results: { taxon: TxS }[] }>(
    `${I}/observations/species_counts?sounds=true&sound_license=${OPEN}&taxon_id=${group}&per_page=100&page=${page}&locale=tr&origin=*`,
  );
  return { total: d.total_results, cards: d.results.map(({ taxon }) => lite(taxon)) };
}

async function taxonKartiYerel(id: number): Promise<Kart> {
  const d = await getJson<{ results: TxS[] }>(`${I}/taxa/${id}?locale=tr`);
  const t = d.results?.[0];
  if (!t) throw new YasamHatasi(404, "Bu canlı küresel veri tabanlarında bulunamadı.");
  const photo = [t.default_photo, ...(t.taxon_photos ?? []).map((p) => p.photo)].find((p) => p?.license_code);
  return {
    id: t.id, latin: t.name, name: cap(t.preferred_common_name), iconic: t.iconic_taxon_name ?? null,
    thumb: photo?.square_url ?? photo?.url ?? null,
    ancestors: t.ancestor_ids ?? (t.ancestors ?? []).map((a) => a.id),
  };
}

/** Bir grubun henüz işlenmemiş türleri (tohum + yerel ölçümler işlenmiş sayılır). */
export async function atlasGrubuYerel(groupId: number, pageRaw: string | number | null) {
  const page = Math.min(200, Math.max(1, Number(pageRaw) || 1));
  const s = await sesliTurlerYerel(groupId, page);
  const done = new Set((await atlasSatirlariYerel()).map((r) => r.taxonId));
  const queue = s.cards.map((c) => c.id).filter((id) => !done.has(id));
  return { total: s.total, queue, more: page * 100 < s.total };
}

async function cozSes(data: ArrayBuffer): Promise<AudioBuffer | null> {
  // Ultrases bantları için yüksek örnekleme hızıyla açmayı dener (tarayıcı izin verirse)
  for (const rate of [192000, 44100]) {
    try {
      return await new OfflineAudioContext(1, 1, rate).decodeAudioData(data.slice(0));
    } catch {}
  }
  return null;
}

/** Bir türün kaydını indirir, ölçer ve yerel atlasa yazar. */
export async function atlasOlcuYerel(input: { taxonId: unknown; group: unknown; page: unknown }): Promise<AtlasRow> {
  const id = Number(input.taxonId);
  if (!Number.isInteger(id) || id < 1) throw new YasamHatasi(400, "Geçersiz tür.");
  const existing = yerelSatirlar().find((r) => r.taxonId === id);
  if (existing) return existing;
  const group = ATLAS_GROUPS.find((g) => g.id === Number(input.group));
  const page = Math.min(200, Math.max(1, Number(input.page) || 1));

  let found: Kart | undefined;
  if (group) {
    try {
      found = (await sesliTurlerYerel(group.id, page)).cards.find((c) => c.id === id);
    } catch {}
  }
  found ??= await taxonKartiYerel(id);
  const card = { latin: found.latin, name: found.name, iconic: found.iconic, thumb: found.thumb };

  let sounds: WorldSound[] = [];
  try {
    sounds = await inatSounds(id, true);
    if (!sounds.length) sounds = await inatSounds(id, false);
  } catch {
    sounds = [];
  }
  const band = searchBand(found.ancestors);
  let best: { m: Measure; sound: WorldSound } | null = null;
  let tries = 0;
  for (const s of band.minRate ? sounds.filter((x) => /wav/.test(x.type)) : sounds) {
    if (tries >= 3) break;
    if (!/mpeg|mp3|wav/.test(s.type) || !allowedMedia(s.url)) continue;
    tries++;
    try {
      const r = await fetch(s.url, { signal: AbortSignal.timeout(20000) });
      if (!r.ok || Number(r.headers.get("content-length") ?? 0) > 12_000_000) continue;
      const pcm = await cozSes(await r.arrayBuffer());
      const m = pcm && pcm.sampleRate >= band.minRate ? measure(pcm, band.minHz, band.steady) : null;
      if (m && (!best || (m.sure && !best.m.sure))) best = { m, sound: s };
      if (m?.sure) break;
    } catch {}
  }
  const row: AtlasRow = {
    taxonId: id, ...card,
    status: best ? (best.m.sure ? "olculdu" : "belirsiz") : "acilamadi",
    peak: best?.m.peak ?? null, low: best?.m.low ?? null, high: best?.m.high ?? null,
    sound: best ? { url: best.sound.url, credit: best.sound.credit, license: best.sound.license, page: best.sound.page } : null,
  };
  yerelKaydet(row);
  return row;
}
