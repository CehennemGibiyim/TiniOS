"use client";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { safeNext, STATIK, yolda, yerelHesap } from "@/lib/mode";
import { LoginForm } from "./LoginForm";

function Icerik() {
  const params = useSearchParams();
  const next = safeNext(params.get("next") ?? undefined);

  useEffect(() => {
    if (STATIK) {
      if (yerelHesap()) window.location.replace(yolda(next));
      return;
    }
    let dead = false;
    fetch(yolda("/api/auth/oturum"), { credentials: "same-origin" })
      .then((r) => r.json().catch(() => ({})))
      .then((d: { user?: unknown }) => {
        if (!dead && d.user) window.location.replace(yolda(next));
      })
      .catch(() => undefined);
    return () => {
      dead = true;
    };
  }, [next]);

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#0b1a12] p-4">
      <div className="wall absolute inset-0" aria-hidden="true" style={{ backgroundImage: `url(${yolda("/duvar/orman.jpg")})` }} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/50" aria-hidden="true" />
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full opacity-25" preserveAspectRatio="none" viewBox="0 0 1200 160" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => {
          const y = 25 + i * 18;
          const d = Array.from({ length: 121 }, (_, k) => `${k ? "L" : "M"}${k * 10} ${(y + Math.sin(k / 9 + i) * 9).toFixed(1)}`).join("");
          return <path key={i} d={d} fill="none" stroke="#86dcb0" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />;
        })}
      </svg>
      <div className="relative flex w-full justify-center py-6">
        <LoginForm next={next} resetToken={params.get("sifirla")?.slice(0, 200) ?? null} />
      </div>
      <p className="absolute inset-x-0 bottom-3 px-4 text-center text-[12px] text-white/70">
        Ağaçtan karıncaya, bakteriden balinaya canlıların frekanslarını dinleyin, ölçün ve araştırın.
      </p>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="grid min-h-dvh place-items-center bg-[#0b1a12] text-white"><p className="text-[15px]">TınıOS açılıyor…</p></main>}>
      <Icerik />
    </Suspense>
  );
}
