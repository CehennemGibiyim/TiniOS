import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth";
import { SESSION_COOKIE, userByToken } from "@/lib/server";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Giriş yap · TınıOS",
  description: "TınıOS hesabınıza giriş yapın ya da misafir olarak gezmeye başlayın.",
  robots: { index: false, follow: false },
};

type Query = { next?: string | string[] };
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

export default async function LoginPage({ searchParams }: { searchParams: Promise<Query> }) {
  const next = safeNext(one((await searchParams).next));
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // Zaten giriş yapılmışsa doğrudan işletim sistemine dön.
  // Veritabanına ulaşılamazsa giriş formu yine de gösterilir; hata formda açıklanır.
  const user = token ? await userByToken(token).catch(() => null) : null;
  if (user) redirect(next);

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#0b1a12] p-4">
      <div className="wall absolute inset-0" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/50" aria-hidden="true" />
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-25" preserveAspectRatio="none" viewBox="0 0 1200 160" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => {
          const y = 25 + i * 18;
          const d = Array.from({ length: 121 }, (_, k) => `${k ? "L" : "M"}${k * 10} ${(y + Math.sin(k / 9 + i) * 9).toFixed(1)}`).join("");
          return <path key={i} d={d} fill="none" stroke="#86dcb0" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />;
        })}
      </svg>
      <div className="relative flex w-full justify-center py-6">
        <LoginForm next={next} />
      </div>
      <p className="absolute inset-x-0 bottom-3 text-center text-[12px] text-white/70">
        Ağaçtan karıncaya, bakteriden balinaya canlıların frekanslarını dinleyin, ölçün ve araştırın.
      </p>
    </main>
  );
}
