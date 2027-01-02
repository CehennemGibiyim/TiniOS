"use client";
import { ATLAMAK_ICIN_TIKLAYIN_METNI, ISLETIM_SLOGANI, OS_ADI } from "@/lib/mode";
import { useEffect } from "react";

/** Ortada yükselip uçlarda sönen dalga */
const WAVE = Array.from({ length: 211 }, (_, i) => `${i ? "L" : "M"}${i + 5} ${(35 + Math.sin(i / 4.2) * 28 * Math.sin((Math.PI * i) / 210) ** 2).toFixed(1)}`).join("");

export function Boot({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600);
    window.addEventListener("keydown", onDone);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onDone);
    };
  }, [onDone]);
  return (
    <div className="boot fixed inset-0 z-[100] grid cursor-pointer place-items-center bg-[#07110c] text-white" onClick={onDone}>
      <div className="grid justify-items-center gap-4 px-6 text-center">
        <svg width="220" height="70" viewBox="0 0 220 70" aria-hidden="true">
          <path className="boot-wave" d={WAVE} fill="none" stroke="#86dcb0" strokeWidth="2.500" strokeLinecap="round" />
        </svg>
        <p className="text-[40px] font-bold leading-none" style={{ fontStretch: "125%" }}>{OS_ADI}</p>
        <p className="text-[13px] text-white/80">{ISLETIM_SLOGANI}</p>
        <div className="h-1 w-56 overflow-hidden rounded-full bg-white/15"><div className="boot-bar h-full rounded-full bg-needle" /></div>
        <p className="text-[12px] text-white/60">{ATLAMAK_ICIN_TIKLAYIN_METNI}</p>
      </div>
    </div>
  );
}
