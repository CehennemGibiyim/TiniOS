import { OS } from "@/components/os/OS";
import { listOrganisms } from "@/lib/server";
import type { Selection } from "@/lib/types";

export const dynamic = "force-dynamic";

type Query = { canli?: string | string[]; tur?: string | string[]; ad?: string | string[] };
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);
/** Her gün başka bir canlı */
const dayIndex = (n: number) => Math.floor(Date.now() / 86_400_000) % n;

export default async function HomePage({ searchParams }: { searchParams: Promise<Query> }) {
  const [organisms, q] = await Promise.all([listOrganisms(null), searchParams]);
  const slug = one(q.canli);
  const tur = Number(one(q.tur));
  const ad = one(q.ad)?.slice(0, 100);
  const deep: Selection | null = slug && /^[a-z0-9-]+$/i.test(slug) ? { kind: "arsiv", slug } : Number.isInteger(tur) && tur > 0 ? { kind: "dunya", id: tur } : ad ? { kind: "dunya", latin: ad } : null;
  const pool = organisms.filter((o) => o.recording && o.image).sort((a, b) => a.id - b.id);
  const today = pool[dayIndex(pool.length)] ?? organisms[0];
  return <OS initial={organisms} deep={deep} todaySlug={today.slug} />;
}
