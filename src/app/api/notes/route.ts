import { db } from "@/db";
import { journalNotes } from "@/db/schema";
import { body, ensureSeed, fail, validRef, workspaceOf } from "@/lib/server";

export async function POST(req: Request) {
  const ws = await workspaceOf(req);
  if (!ws) return fail("Çalışma alanı bulunamadı.");
  const b = await body(req);
  const text = typeof b.body === "string" ? b.body.trim() : "";
  const label = typeof b.label === "string" ? b.label.trim().slice(0, 120) : "";
  if (!text || text.length > 2000) return fail("Not 1–2000 karakter olmalı.");
  if (!validRef(b.ref) || !label) return fail("Canlı bulunamadı.", 404);
  await ensureSeed();
  const [row] = await db.insert(journalNotes).values({ workspace: ws, ref: b.ref, label, body: text }).returning({ id: journalNotes.id, ref: journalNotes.ref, label: journalNotes.label, body: journalNotes.body, createdAt: journalNotes.createdAt });
  return Response.json(row, { status: 201 });
}
