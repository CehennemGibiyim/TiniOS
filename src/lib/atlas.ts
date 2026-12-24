import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { atlas } from "@/db/schema";
import { ensureSeed } from "./server";
import type { TaxonLite } from "./types";

/** Atlasta ölçülmüş türlere frekanslarını ekler. */
export async function withFreq<T extends TaxonLite>(list: T[]): Promise<T[]> {
  const ids = list.flatMap((t) => (t.id ? [t.id] : []));
  if (!ids.length) return list;
  await ensureSeed();
  const rows = await db.select({ id: atlas.taxonId, peak: atlas.peak }).from(atlas).where(and(inArray(atlas.taxonId, ids), eq(atlas.status, "olculdu")));
  const hz = new Map(rows.map((r) => [r.id, r.peak]));
  return list.map((t) => {
    const v = t.id ? hz.get(t.id) : null;
    return v ? { ...t, hz: v } : t;
  });
}

/** Türün atlastaki ölçümü (yoksa null) */
export async function atlasValue(id: number | null) {
  if (!id) return null;
  await ensureSeed();
  const [row] = await db.select().from(atlas).where(and(eq(atlas.taxonId, id), eq(atlas.status, "olculdu")));
  if (!row?.peak || !row.low || !row.high || !row.sound) return null;
  return { peak: row.peak, low: row.low, high: row.high, credit: row.sound.credit, license: row.sound.license, page: row.sound.page };
}

export async function measuredCount() {
  await ensureSeed();
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(atlas).where(eq(atlas.status, "olculdu"));
  return row?.n ?? 0;
}
