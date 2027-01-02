"use client";
import { apiFetch } from "@/lib/localApi";
import { useEffect, useState } from "react";
import type { Organism, TaxonLite } from "@/lib/types";
import { fmt, RANKS, short, ZONES, zoneOf } from "@/lib/freq";
import { Loading, Thumb } from "../bits";
import { useOs } from "../os/context";
import { adiylaBulunamadiMetni, DUNYADAKI_BUTUN_BASLIGI, EN_AZ_IKI_HARF_METNI, FREKANSI_ISLENMIS_BASLIGI, FREKANS_ATLASI_OLCUMU_BASLIGI, KURESEL_TARAMA_METNI } from "@/lib/mode";

export const norm = (s: string) => s.toLocaleLowerCase("tr");

export function useSpeciesSearch(q: string) {
  const [state, setState] = useState<{ q: string; items: TaxonLite[]; error?: string } | null>(null);
  const term = q.trim();
  useEffect(() => {
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await apiFetch(`/api/yasam/ara?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setState({ q: term, items: d });
      } catch (e) {
        if (!ctrl.signal.aborted) setState({ q: term, items: [], error: (e as Error).message });
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [term]);
  const done = state?.q === term ? state : null;
  return { items: done?.items ?? [], error: done?.error, busy: term.length >= 2 && !done };
}

export function matchOrganisms(list: Organism[], q: string) {
  const t = norm(q.trim());
  return t ? list.filter((o) => norm(`${o.name} ${o.latin} ${o.habitat} ${o.group}`).includes(t)) : [];
}

export function Results({ q, onPicked }: { q: string; onPicked?: () => void }) {
  const os = useOs();
  const world = useSpeciesSearch(q);
  const local = matchOrganisms(os.organisms, q).slice(0, 8);
  const row = "flex w-full items-center gap-3 rounded-lg p-1.5 text-left hover:bg-wash";
  return (
    <div className="grid gap-4">
      {local.length > 0 && (
        <section>
          <h3 className="px-1.5 text-[13px] font-bold">{FREKANSI_ISLENMIS_BASLIGI}</h3>
          <ul>
            {local.map((o) => (
              <li key={o.id}>
                <button type="button" className={row} onClick={() => { os.show({ kind: "arsiv", slug: o.slug }); onPicked?.(); }}>
                  <Thumb src={o.thumb} name={o.name} size={40} hz={o.peak} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold leading-tight">{o.name}</span><i className="block truncate text-[12px] text-soft">{o.latin}</i></span>
                  <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums" style={{ color: ZONES[zoneOf(o.peak)].color }}>{short(o)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-live="polite">
        <h3 className="px-1.5 text-[13px] font-bold">{DUNYADAKI_BUTUN_BASLIGI}</h3>
        {q.trim().length < 2 ? (
          <p className="px-1.5 text-[13px] text-soft">{EN_AZ_IKI_HARF_METNI}</p>
        ) : world.busy ? (
          <div className="p-1.5"><Loading text={KURESEL_TARAMA_METNI} /></div>
        ) : world.error ? (
          <p className="px-1.5 text-[13px] text-[#8b2209]">{world.error}</p>
        ) : world.items.length ? (
          <ul>
            {world.items.map((t) => (
              <li key={t.latin}>
                <button type="button" className={row} onClick={() => { os.show(t.id ? { kind: "dunya", id: t.id, label: t.name ?? t.latin } : { kind: "dunya", latin: t.latin, label: t.name ?? t.latin }); onPicked?.(); }}>
                  <Thumb src={t.thumb} name={t.name ?? t.latin} size={40} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold leading-tight">{t.name ?? t.latin}</span><i className="block truncate text-[12px] text-soft">{t.latin}</i></span>
                  {t.hz ? (
                    <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums" style={{ color: ZONES[zoneOf(t.hz)].color }} title={FREKANS_ATLASI_OLCUMU_BASLIGI}>{fmt(t.hz)}</span>
                  ) : (
                    <span className="whitespace-nowrap text-[12px] text-soft">{RANKS[t.rank] ?? ""}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-1.5 text-[13px]">{adiylaBulunamadiMetni(q.trim())}</p>
        )}
      </section>
    </div>
  );
}
