import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { journalFavorites } from "@/db/schema";
import { body, ensureSeed, fail, validRef, workspaceOf } from "@/lib/server";

export async function PUT(req: Request) {
  const ws = await workspaceOf(req);
  const b = await body(req);
  if (!ws || !validRef(b.ref)) return fail("Canlı bulunamadı.", 404);
  const s = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
  await ensureSeed();
  if (b.on === true) {
    const thumb = s(b.thumb, 800_000);
    await db.insert(journalFavorites).values({ workspace: ws, ref: b.ref, label: s(b.label, 120) || b.ref, latin: s(b.latin, 120), thumb: /^(https:\/\/|\/canlilar\/|data:image\/)/.test(thumb) ? thumb : null }).onConflictDoNothing();
  } else await db.delete(journalFavorites).where(and(eq(journalFavorites.workspace, ws), eq(journalFavorites.ref, b.ref)));
  return Response.json({ ok: true });
}
