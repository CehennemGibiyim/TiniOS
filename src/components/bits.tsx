"use client";
import type { ReactNode } from "react";
import type { Affected } from "@/lib/types";
import { LEVELS, ZONES, zoneOf } from "@/lib/freq";
import { useResolvedImage } from "@/lib/medya-remote";

const paths = {
  play: "M7 4.500v15l12-7.500z",
  stop: "M6 6h12v12H6z",
  close: "M6 6l12 12M18 6L6 18",
  max: "M5 5h14v14H5z",
  min: "M5 12h14",
  star: "M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z",
  mic: "M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3",
  vol: "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 010 6M18 6.500a7.800 7.800 0 010 11",
  prev: "M14.500 6l-6 6 6 6",
  next: "M9.500 6l6 6-6 6",
  search: "M10.500 4.500a6 6 0 100 12 6 6 0 000-12zM15 15l4.500 4.500",
  home: "M4 11l8-6.500 8 6.500M6.500 9.500V19h11V9.500",
  power: "M12 4v8M7.500 6.800a7 7 0 109 0",
  screen: "M3.500 5h17v11h-17zM9 20h6M12 16v4",
  link: "M14 5h5v5M19 5l-8 8M18 14v5H5V6h5",
} as const;
export function Icon({ name, size = 18, fill = false }: { name: keyof typeof paths; size?: number; fill?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={paths[name]} />
    </svg>
  );
}

export const EFFECT: Record<Affected["effect"], { label: string; cls: string }> = {
  fayda: { label: "Yarar görür", cls: "bg-[#d5ecdf] text-[#0a4f35]" },
  zarar: { label: "Zarar görür", cls: "bg-[#fbdcd3] text-[#8b2209]" },
  bilgi: { label: "Tepki verir", cls: "bg-[#e3e8e5] text-[#33463b]" },
};

export function Evidence({ level }: { level: number }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-[13px] font-semibold">
      <span className="flex gap-[3px]" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <span key={i} className={`h-2.5 w-4 rounded-[2px] ${i <= level ? "bg-ink" : "bg-transparent shadow-[inset_0_0_0_1px_#9db3a5]"}`} />
        ))}
      </span>
      {LEVELS[level]}
    </span>
  );
}

export function Thumb({ src, name, size, hz }: { src: string | null; name: string; size: number; hz?: number }) {
  const z = ZONES[zoneOf(hz ?? 400)];
  // Yerel dosya yoksa aynı canlının gerçek fotoğrafı kaynağından getirilir (bkz. medya-remote).
  const img = useResolvedImage(src, null, name);
  return img.src && !img.broken ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={img.src} alt="" width={size} height={size} loading="lazy" onError={img.onError} className="shrink-0 rounded-md object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-md font-bold" style={{ width: size, height: size, background: z.tint, color: z.color, fontSize: size * 0.4 }} aria-hidden="true">
      {name.charAt(0).toLocaleUpperCase("tr")}
    </span>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full overflow-x-auto rounded-lg bg-[#dde8e0] p-[3px]">
      {options.map((x) => (
        <button key={x.id} type="button" aria-pressed={value === x.id} onClick={() => onChange(x.id)} className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-2 text-[13px] font-semibold ${value === x.id ? "bg-white shadow-[0_1px_2px_rgb(8_28_19/0.25)]" : "text-soft hover:text-ink"}`}>
          {x.label}
        </button>
      ))}
    </div>
  );
}

export const Loading = ({ text }: { text: string }) => (
  <p role="status" className="flex items-center gap-2.5 text-[14px] text-soft">
    <span className="size-4 animate-spin rounded-full border-2 border-line border-t-ink" aria-hidden="true" />
    {text}
  </p>
);
