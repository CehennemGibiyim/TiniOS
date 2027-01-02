"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { OS } from "@/components/os/OS";
import { ACILIYOR_METNI, MISAFIR_ADI, OS_ADI, STATIK, yolda, yerelHesap } from "@/lib/mode";
import { cekirdekCanlilar } from "@/lib/localApi";
import type { Account, Selection } from "@/lib/types";

/** Her gün başka bir canlı */
const gununIndex = (n: number) => (n > 0 ? Math.floor(Date.now() / 86_400_000) % n : 0);

function Yukleniyor() {
  return (
    <div className="grid min-h-dvh place-items-center bg-[#07110c] text-white">
      <div className="grid justify-items-center gap-3 text-center">
        <p className="text-[40px] font-bold leading-none" style={{ fontStretch: "125%" }}>{OS_ADI}</p>
        <p className="text-[13px] text-white/70">{ACILIYOR_METNI}</p>
      </div>
    </div>
  );
}

function Icerik() {
  const params = useSearchParams();
  const [account, setAccount] = useState<Account | null>(null);

  const slug = params.get("canli");
  const tur = Number(params.get("tur"));
  const ad = params.get("ad")?.slice(0, 100) ?? null;
  const deep: Selection | null =
    slug && /^[a-z0-9-]+$/i.test(slug) ? { kind: "arsiv", slug }
    : Number.isInteger(tur) && tur > 0 ? { kind: "dunya", id: tur }
    : ad ? { kind: "dunya", latin: ad }
    : null;

  useEffect(() => {
    let dead = false;
    // Giriş sonrası dönülecek derin bağlantıyı koru
    const qs = new URLSearchParams();
    for (const k of ["canli", "tur", "ad"]) {
      const v = params.get(k);
      if (v) qs.set(k, v);
    }
    const giriseGit = () => {
      const next = qs.toString() ? `/?${qs.toString()}` : "/";
      window.location.replace(yolda(`/giris?next=${encodeURIComponent(next)}`));
    };
    if (STATIK) {
      const h = yerelHesap();
      if (!h) giriseGit();
      else {
        const t = setTimeout(() => {
          if (!dead) setAccount(h);
        }, 0);
        return () => {
          dead = true;
          clearTimeout(t);
        };
      }
      return;
    }
    fetch(yolda("/api/auth/oturum"), { credentials: "same-origin" })
      .then(async (r) => {
        if (dead) return;
        if (!r.ok) return giriseGit();
        const d = (await r.json().catch(() => ({}))) as { user?: { name: string; email: string } | null; guest?: boolean };
        if (d.user) setAccount({ name: d.user.name, email: d.user.email, guest: false });
        else if (d.guest) setAccount({ name: MISAFIR_ADI, email: "", guest: true });
        else giriseGit();
      })
      .catch(() => {
        if (!dead) giriseGit();
      });
    return () => {
      dead = true;
    };
    // params yalnızca ilk adreste anlamlıdır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!account) return <Yukleniyor />;

  const pool = cekirdekCanlilar.filter((o) => o.recording && o.image).sort((a, b) => a.id - b.id);
  const today = pool[gununIndex(pool.length)] ?? cekirdekCanlilar[0];
  return <OS initial={cekirdekCanlilar} deep={deep} todaySlug={today?.slug ?? ""} account={account} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<Yukleniyor />}>
      <Icerik />
    </Suspense>
  );
}
