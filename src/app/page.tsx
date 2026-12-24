import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { OS } from "@/components/os/OS";
import { GUEST_COOKIE, SESSION_COOKIE, listOrganisms, userByToken, userWorkspace } from "@/lib/server";
import type { Account, Selection } from "@/lib/types";

export const dynamic = "force-dynamic";

type Query = { canli?: string | string[]; tur?: string | string[]; ad?: string | string[] };
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);
/** Her gün başka bir canlı */
const dayIndex = (n: number) => (n > 0 ? Math.floor(Date.now() / 86_400_000) % n : 0);

export default async function HomePage({ searchParams }: { searchParams: Promise<Query> }) {
  const [q, jar] = await Promise.all([searchParams, cookies()]);
  const token = jar.get(SESSION_COOKIE)?.value;
  const user = token ? await userByToken(token).catch(() => null) : null;
  const guest = jar.get(GUEST_COOKIE)?.value === "1";

  // Giriş sayfası sitenin ön kapısıdır: hesap ya da misafir çerezi yoksa girişe yönlendir.
  // Derin bağlantı (canli/tur/ad) kaybolmaz; giriş sonrası aynı adrese dönülür.
  if (!user && !guest) {
    const p = new URLSearchParams();
    for (const k of ["canli", "tur", "ad"] as const) {
      const v = one(q[k]);
      if (v) p.set(k, v);
    }
    const qs = p.toString();
    redirect(`/giris?next=${encodeURIComponent(qs ? `/?${qs}` : "/")}`);
  }

  const account: Account = user ? { name: user.name, email: user.email, guest: false } : { name: "Misafir", email: "", guest: true };
  const organisms = await listOrganisms(user ? userWorkspace(user.id) : null);
  const slug = one(q.canli);
  const tur = Number(one(q.tur));
  const ad = one(q.ad)?.slice(0, 100);
  const deep: Selection | null = slug && /^[a-z0-9-]+$/i.test(slug) ? { kind: "arsiv", slug } : Number.isInteger(tur) && tur > 0 ? { kind: "dunya", id: tur } : ad ? { kind: "dunya", latin: ad } : null;
  const pool = organisms.filter((o) => o.recording && o.image).sort((a, b) => a.id - b.id);
  const today = pool[dayIndex(pool.length)] ?? organisms[0];
  return <OS initial={organisms} deep={deep} todaySlug={today?.slug ?? ""} account={account} />;
}
