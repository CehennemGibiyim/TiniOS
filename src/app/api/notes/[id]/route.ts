import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { journalNotes } from "@/db/schema";
import { fail, workspaceOf } from "@/lib/server";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ws = await workspaceOf(req);
  const id = Number((await params).id);
  if (!ws || !Number.isInteger(id)) return fail("Not bulunamadı.", 404);
  await db.delete(journalNotes).where(and(eq(journalNotes.id, id), eq(journalNotes.workspace, ws)));
  return Response.json({ ok: true });
}
