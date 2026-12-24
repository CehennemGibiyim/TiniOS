import { db } from "@/db";
import { measurements } from "@/db/schema";
import { body, ensureSeed, fail, validRef, workspaceOf } from "@/lib/server";

export async function POST(req: Request) {
  const ws = await workspaceOf(req);
  if (!ws) return fail("Çalışma alanı bulunamadı.");
  const b = await body(req);
  const label = typeof b.label === "string" ? b.label.trim().slice(0, 120) : "";
  const [peak, low, high] = [Number(b.peak), Number(b.low), Number(b.high)];
  const source = (["mikrofon", "dosya", "kayit"] as const).find((s) => s === b.source);
  const spectrum = Array.isArray(b.spectrum) ? b.spectrum.slice(0, 128).map((v) => Math.min(1, Math.max(0, Number(v) || 0))) : [];
  if (!label) return fail("Ölçüme bir ad verin.");
  if (!source || ![peak, low, high].every((x) => Number.isFinite(x) && x > 0 && x < 2e6)) return fail("Ölçüm okunamadı.");
  await ensureSeed();
  const [row] = await db.insert(measurements).values({ workspace: ws, ref: validRef(b.ref) ? b.ref : null, label, peak, low, high, source, spectrum }).returning();
  const { workspace, ...out } = row;
  void workspace;
  return Response.json(out, { status: 201 });
}
