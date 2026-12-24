import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { videos } from "@/db/schema";
import { fail, workspaceOf } from "@/lib/server";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ws = await workspaceOf(req);
  const id = Number((await params).id);
  if (!ws || !Number.isInteger(id)) return fail("Video bulunamadı.", 404);
  const gone = await db.delete(videos).where(and(eq(videos.id, id), eq(videos.workspace, ws))).returning({ id: videos.id });
  return gone.length ? Response.json({ ok: true }) : fail("Video bulunamadı.", 404);
}
