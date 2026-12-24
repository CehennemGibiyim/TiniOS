"use client";
import { playOrganism } from "@/lib/audio";
import { fmt, short } from "@/lib/freq";
import { Icon, Thumb } from "../bits";
import { useOs } from "../os/context";

/** Verilen frekansa logaritmik ölçekte en yakın arşiv canlıları. Tür tanıma değildir. */
export function Near({ hz, dark }: { hz: number; dark?: boolean }) {
  const os = useOs();
  const list = [...os.organisms]
    .map((o) => ({ o, d: hz >= o.min && hz <= o.max ? Math.abs(Math.log(o.peak / hz)) * 0.25 : Math.abs(Math.log(o.peak / hz)) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 6);
  return (
    <ul className="grid gap-1.5 @xl:grid-cols-2">
      {list.map(({ o }) => (
        <li key={o.id} className={`flex items-center gap-1 rounded-lg ${dark ? "bg-white/8 hover:bg-white/15" : "border border-line hover:bg-wash"}`}>
          <button type="button" onClick={() => os.show({ kind: "arsiv", slug: o.slug })} className="flex min-w-0 flex-1 items-center gap-3 p-1.5 text-left">
            <Thumb src={o.thumb} name={o.name} size={40} hz={o.peak} />
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold leading-tight">{o.name}</span>
              <span className={`block truncate text-[12px] tabular-nums ${dark ? "text-white/80" : "text-soft"}`}>{short(o)}{hz >= o.min && hz <= o.max ? ` · ${fmt(hz)} aralığında` : ""}</span>
            </span>
          </button>
          <button type="button" aria-label={`${o.name} sesini çal`} onClick={() => playOrganism(o)} className="mr-1 grid size-9 shrink-0 place-items-center rounded-full"><Icon name="play" size={15} fill /></button>
        </li>
      ))}
    </ul>
  );
}
