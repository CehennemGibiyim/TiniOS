import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { journalFavorites, journalNotes, organisms } from "@/db/schema";
import { fail, workspaceOf } from "@/lib/server";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ws = await workspaceOf(req);
  const id = Number((await params).id);
  if (!ws || !Number.isInteger(id)) return fail("Canlı bulunamadı.", 404);
  const gone = await db.delete(organisms).where(and(eq(organisms.id, id), eq(organisms.workspace, ws))).returning({ id: organisms.id, slug: organisms.slug });
  if (gone.length) {
    const ref = `o:${gone[0].slug}`;
    await db.delete(journalNotes).where(and(eq(journalNotes.workspace, ws), eq(journalNotes.ref, ref)));
    await db.delete(journalFavorites).where(and(eq(journalFavorites.workspace, ws), eq(journalFavorites.ref, ref)));
  }
  return gone.length ? Response.json({ ok: true }) : fail("Yalnızca kendi eklediğiniz canlıyı silebilirsiniz.", 404);
}
