import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { journalFavorites, journalNotes, measurements } from "@/db/schema";
import { fail, listOrganisms, workspaceOf } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ws = await workspaceOf(req);
  if (!ws) return fail("Çalışma alanı bulunamadı.");
  const organisms = await listOrganisms(ws);
  const [notes, favorites, measured] = await Promise.all([
    db.select({ id: journalNotes.id, ref: journalNotes.ref, label: journalNotes.label, body: journalNotes.body, createdAt: journalNotes.createdAt }).from(journalNotes).where(eq(journalNotes.workspace, ws)).orderBy(desc(journalNotes.id)),
    db.select({ ref: journalFavorites.ref, label: journalFavorites.label, latin: journalFavorites.latin, thumb: journalFavorites.thumb }).from(journalFavorites).where(eq(journalFavorites.workspace, ws)).orderBy(desc(journalFavorites.createdAt)),
    db.select({ id: measurements.id, ref: measurements.ref, label: measurements.label, peak: measurements.peak, low: measurements.low, high: measurements.high, source: measurements.source, spectrum: measurements.spectrum, createdAt: measurements.createdAt }).from(measurements).where(eq(measurements.workspace, ws)).orderBy(desc(measurements.id)),
  ]);
  return Response.json({ organisms, notes, favorites, measurements: measured });
}
