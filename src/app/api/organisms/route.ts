import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { organisms } from "@/db/schema";
import { body, fail, listOrganisms, toOrganism, workspaceOf, ensureSeed } from "@/lib/server";
import { makeSynth, PATTERNS } from "@/lib/synth";
import { GROUPS } from "@/lib/groups";
import type { Affected } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return Response.json(await listOrganisms(await workspaceOf(req)));
}

export async function POST(req: Request) {
  const ws = await workspaceOf(req);
  if (!ws) return fail("Çalışma alanı bulunamadı.");
  const b = await body(req);
  const s = (k: string, n: number) => (typeof b[k] === "string" ? (b[k] as string).trim().slice(0, n) : "");
  const name = s("name", 80);
  const latin = s("latin", 100);
  const [min, peak, max] = [Number(b.min), Number(b.peak), Number(b.max)];
  const level = Number(b.humanLevel);
  const pattern = PATTERNS.find((p) => p.id === b.pattern)?.id;
  const group = GROUPS.find((g) => g === b.group);
  if (!name) return fail("Canlının adını yazın.");
  if (![min, peak, max].every((x) => Number.isFinite(x) && x >= 1 && x <= 1_200_000)) return fail("Frekanslar 1 Hz ile 1.200.000 Hz arasında olmalı.");
  if (!(min <= peak && peak <= max)) return fail("Sıralama şöyle olmalı: en düşük ≤ baskın ≤ en yüksek.");
  if (!pattern || !group || ![0, 1, 2, 3].includes(level)) return fail("Ses biçimi, grup ve kanıt düzeyini seçin.");
  const url = s("sourceUrl", 500);
  if (url && !/^https?:\/\//i.test(url)) return fail("Kaynak bağlantısı http:// veya https:// ile başlamalı.");
  const image = typeof b.image === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.image) ? b.image : null;
  if (image && image.length > 700_000) return fail("Fotoğraf çok büyük.");
  const who = s("who", 100);
  const affected: Affected[] = who ? [{ who, effect: "fayda", text: s("whoText", 400) || "Açıklama eklenmedi." }] : [];
  const humanText = s("humanText", 800);
  await ensureSeed();
  const [row] = await db
    .insert(organisms)
    .values({
      slug: `ozel-${randomUUID()}`, workspace: ws, name, latin, group, signal: peak > 20000 ? "ultrases" : "ses", habitat: s("habitat", 80) || "Belirtilmedi", min, peak, max,
      origin: s("origin", 600) || "Belirtilmedi.", purpose: s("purpose", 600) || "Belirtilmedi.",
      humanLevel: level, humanPath: level === 0 ? "yok" : "doğrudan",
      humanTitle: level === 0 ? "Kanıtlanmış bir faydası yok" : "Sizin değerlendirmeniz", humanText: humanText || "Açıklama eklenmedi.",
      affected, sources: url ? [{ title: s("sourceTitle", 200) || url, url }] : [],
      synth: makeSynth(pattern, min, peak, max), recording: null, image, thumb: image,
    })
    .returning();
  return Response.json(toOrganism(row), { status: 201 });
}
