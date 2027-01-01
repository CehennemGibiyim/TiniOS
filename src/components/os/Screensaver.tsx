"use client";
import { EKRAN_KORUYUCUDAN_CIK_ETIKETI } from "@/lib/mode";
import { useEffect, useState } from "react";
import { short, stretch, ZONES, zoneOf } from "@/lib/freq";
import { Portrait } from "../viz/Portrait";
import { useOs } from "./context";

export function Screensaver({ onExit }: { onExit: () => void }) {
  const os = useOs();
  const list = os.organisms.filter((o) => o.image && !o.own);
  const [i, setI] = useState(() => Math.floor(Math.random() * list.length));
  useEffect(() => {
    const t = setInterval(() => setI((n) => n + 7), 7000);
    window.addEventListener("keydown", onExit);
    return () => {
      clearInterval(t);
      window.removeEventListener("keydown", onExit);
    };
  }, [onExit]);
  const o = list[i % list.length];
  if (!o) return null;
  const z = ZONES[zoneOf(o.peak)];
  return (
    <button type="button" onClick={onExit} aria-label={EKRAN_KORUYUCUDAN_CIK_ETIKETI} className="fixed inset-0 z-[90] grid grid-rows-[1fr_auto] gap-4 bg-ink p-4 text-left text-white lg:p-10">
      <span className="mx-auto block aspect-[4/3] max-h-full min-h-0 w-full max-w-[min(100%,calc((100dvh-220px)*4/3))] self-center overflow-hidden rounded-2xl" style={{ background: z.tint }}>
        <Portrait id={o.slug} image={o.image} hz={o.peak} on={false} label={o.name} />
      </span>
      <span className="text-center">
        <span className="block text-[22px] font-semibold">{o.name}</span>
        <span className="block text-[46px] font-bold leading-tight tabular-nums lg:text-[60px]" style={{ color: z.light, fontStretch: stretch(o.peak) }}>{short(o)}</span>
      </span>
    </button>
  );
}
