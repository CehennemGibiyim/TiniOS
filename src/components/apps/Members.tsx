"use client";
import type { Organism } from "@/lib/types";
import { playOrganism, stop, useAudio } from "@/lib/audio";
import { short, ZONES, zoneOf } from "@/lib/freq";
import { Icon, Thumb } from "../bits";
import { useOs } from "../os/context";

/** Bir sınıflandırma grubuna giren arşiv canlıları */
export const membersOf = (list: Organism[], taxon: string, lineages: Record<string, string[]>) => list.filter((o) => !o.own && o.latin !== taxon && lineages[o.slug]?.includes(taxon));

export function Members({ title, list }: { title: string; list: Organism[] }) {
  const os = useOs();
  const au = useAudio();
  return (
    <section>
      <h3 className="text-[17px] font-bold">{title} <span className="font-medium text-soft">({list.length})</span></h3>
      <ul className="mt-2 grid max-h-80 gap-1.5 overflow-y-auto @md:grid-cols-2">
        {list.map((o) => {
          const on = !!au.key?.endsWith(`:${o.slug}`);
          return (
            <li key={o.id} className="flex items-center gap-1 rounded-lg border border-line bg-pane">
              <button type="button" onClick={() => os.show({ kind: "arsiv", slug: o.slug })} className="flex min-w-0 flex-1 items-center gap-2.5 p-1.5 text-left hover:bg-wash">
                <Thumb src={o.thumb} name={o.name} size={40} hz={o.peak} />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold leading-tight">{o.name}</span>
                  <span className="block truncate text-[12px] font-semibold tabular-nums" style={{ color: ZONES[zoneOf(o.peak)].color }}>{short(o)}</span>
                </span>
              </button>
              <button type="button" aria-label={on ? `${o.name} sesini durdur` : `${o.name} sesini çal`} onClick={() => (on ? stop() : playOrganism(o))} className={`mr-1 grid size-9 shrink-0 place-items-center rounded-full ${on ? "text-needle" : "text-soft hover:text-ink"}`}>
                <Icon name={on ? "stop" : "play"} size={14} fill />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
