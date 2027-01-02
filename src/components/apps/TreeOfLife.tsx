"use client";
import { apiFetch } from "@/lib/localApi";
import { useEffect, useState } from "react";
import type { Branch, TaxonLite } from "@/lib/types";
import { count, fmt, RANKS, ZONES, zoneOf } from "@/lib/freq";
import { Icon, Loading, Thumb } from "../bits";
import { useOs } from "../os/context";
import { DAL_YUKLENIYOR_METNI, YASAM_AGACI_BASLIGI, ADI_KONMUS_ILK, TUR_ACILABILIR_NOTU, TANESININ_SES_KAYDI_NOTU, AGAC_ACIKLAMASI, BUTUN_CANLILARDA_ARA_ETIKETI, TUM_YASAM_METNI, BELGESELLERI_IZLE_METNI, FREKANS_DOSYASINI_AC_METNI, ALT_DALLAR_BASLIGI, BU_DALDA_DINLENEBILENLER_BASLIGI, FREKANS_YAZANLAR_NOTU, enCokGozlenenMetni, kayitEtiketi, YENIDEN_DENE_METNI, BU_DALDAN_FREKANSI_ISLENENLER_BASLIGI, DAL_YOLU_ETIKETI, YASAM_AGACI_ARA_YER_TUTUCU } from "@/lib/mode";
import { Results } from "./search";
import { Members, membersOf } from "./Members";
import lineages from "@/data/lineage.json";

const ROOT = 48460;
const big = (url: string | null) => url?.replace("/square.", "/medium.") ?? null;
const LEAF = ["species", "subspecies", "variety", "form", "hybrid"];

export function TreeOfLife() {
  const os = useOs();
  const [id, setId] = useState(ROOT);
  const [state, setState] = useState<{ id: number; branch?: Branch; error?: string } | null>(null);
  const [retry, setRetry] = useState(0);
  const [q, setQ] = useState("");
  const { loadStats, stats } = os;
  useEffect(() => {
    loadStats();
  }, [loadStats]);
  useEffect(() => {
    let dead = false;
    const run = async () => {
      try {
        const r = await apiFetch(`/api/yasam/dal?id=${id}`);
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        if (!dead) setState({ id, branch: d });
      } catch (e) {
        if (!dead) setState({ id, error: (e as Error).message || "Dal açılamadı." });
      }
    };
    void run();
    return () => {
      dead = true;
    };
  }, [id, retry]);

  const cur = state?.id === id ? state : null;
  const b = cur?.branch;
  const openTaxon = (t: TaxonLite) => os.show({ kind: "dunya", id: t.id!, label: t.name ?? t.latin });
  const visit = (t: TaxonLite) => (LEAF.includes(t.rank) ? openTaxon(t) : setId(t.id!));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5 p-4 @3xl:p-6">
      <header className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-72">
          <h2 className="text-[28px] font-bold leading-tight" style={{ fontStretch: "115%" }}>{YASAM_AGACI_BASLIGI}</h2>
          <p className="mt-1 max-w-[62ch] text-[14px]">
            {stats ? <>{ADI_KONMUS_ILK} <b className="tabular-nums">{count(stats.known)}</b> {TUR_ACILABILIR_NOTU} <b className="tabular-nums">{count(stats.recorded)}</b> {TANESININ_SES_KAYDI_NOTU}</> : AGAC_ACIKLAMASI}
          </p>
        </div>
        <label className="relative block w-full @2xl:w-80">
          <span className="sr-only">{BUTUN_CANLILARDA_ARA_ETIKETI}</span>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft"><Icon name="search" size={16} /></span>
          <input className="field pl-9!" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={YASAM_AGACI_ARA_YER_TUTUCU} />
        </label>
      </header>

      {q.trim() ? (
        <Results q={q} />
      ) : (
        <>
          <nav aria-label={DAL_YOLU_ETIKETI} className="flex flex-wrap items-center gap-1 text-[13px]">
            <button type="button" className={`rounded px-1.5 py-1 hover:bg-wash ${id === ROOT ? "font-bold" : ""}`} onClick={() => setId(ROOT)}>{TUM_YASAM_METNI}</button>
            {b && id !== ROOT &&
              [...b.path, b.node].filter((p, i, all) => p.id !== ROOT && (p.id === id || p.latin !== all[i + 1]?.latin)).map((p) => (
                <span key={p.id} className="flex items-center gap-1">
                  <span aria-hidden="true" className="text-soft">›</span>
                  <button type="button" title={RANKS[p.rank]} className={`rounded px-1.5 py-1 hover:bg-wash ${p.id === id ? "font-bold" : ""}`} onClick={() => setId(p.id!)}>{p.name ?? p.latin}</button>
                </span>
              ))}
          </nav>

          {!cur && <Loading text={DAL_YUKLENIYOR_METNI} />}
          {cur?.error && (
            <div className="grid justify-items-start gap-2">
              <p role="alert">{cur.error}</p>
              <button type="button" className="btn" onClick={() => { setState(null); setRetry((n) => n + 1); }}>{YENIDEN_DENE_METNI}</button>
            </div>
          )}

          {b && id === ROOT && (
            <ul className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
              {b.children.map((t) => {
                const k = stats?.kingdoms.find((x) => x.inatId === t.id);
                return (
                  <li key={t.latin}>
                    <button type="button" onClick={() => setId(t.id!)} className="group relative block aspect-[4/5] w-full overflow-hidden rounded-xl bg-ink text-left text-white @3xl:aspect-[3/4]">
                      {t.thumb && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={big(t.thumb)!} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      )}
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/65 to-transparent p-3 pt-10">
                        <span className="block text-[18px] font-bold leading-tight">{t.name ?? t.latin}</span>
                        <span className="block text-[12px] text-white/85">
                          {k ? <>{count(k.known)} tür · {count(k.recorded)} sesli</> : t.latin === "Viruses" ? "Canlı sayılıp sayılmadığı tartışmalı" : <i>{t.latin}</i>}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {b && id !== ROOT && (
            <>
              <section className="flex flex-wrap items-center gap-4 rounded-xl bg-wash p-4">
                <Thumb src={b.node.thumb} name={b.node.name ?? b.node.latin} size={72} />
                <div className="min-w-0 flex-1 basis-48">
                  <h3 className="text-[22px] font-bold leading-tight">{b.node.name ?? b.node.latin}</h3>
                  <p className="text-[13px] text-soft"><i>{b.node.latin}</i> · {RANKS[b.node.rank] ?? b.node.rank} · {count(b.soundTotal)} türün ses kaydı var</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn bg-needle! hover:bg-[#b92f0f]!" onClick={() => os.openDocumentary({ kind: "dunya", id: b.node.id!, label: b.node.name ?? b.node.latin })}>
                    <Icon name="play" size={14} fill /> {BELGESELLERI_IZLE_METNI}
                  </button>
                  <button type="button" className="btn" onClick={() => openTaxon(b.node)}>{FREKANS_DOSYASINI_AC_METNI}</button>
                </div>
              </section>

              {membersOf(os.organisms, b.node.latin, lineages).length > 0 && <Members title={BU_DALDAN_FREKANSI_ISLENENLER_BASLIGI} list={membersOf(os.organisms, b.node.latin, lineages)} />}

              {b.children.length > 0 && (
                <section>
                  <h3 className="text-[17px] font-bold">{ALT_DALLAR_BASLIGI} <span className="font-medium text-soft">({count(b.childTotal)}{b.childTotal > b.children.length ? enCokGozlenenMetni(b.children.length) : ""})</span></h3>
                  <Grid items={b.children} onPick={visit} sub={(t) => RANKS[t.rank] ?? t.rank} />
                </section>
              )}
              {b.sounds.length > 0 && (
                <section>
                  <h3 className="text-[17px] font-bold">{BU_DALDA_DINLENEBILENLER_BASLIGI}</h3>
                  {b.sounds.some((t) => t.hz) && <p className="text-[12px] text-soft">{FREKANS_YAZANLAR_NOTU}</p>}
                  <Grid items={b.sounds} onPick={openTaxon} sub={(t) => kayitEtiketi(count(t.count ?? 0))} />
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

function Grid({ items, onPick, sub }: { items: TaxonLite[]; onPick: (t: TaxonLite) => void; sub: (t: TaxonLite) => string }) {
  return (
    <ul className="mt-2 grid grid-cols-1 gap-1.5 @md:grid-cols-2 @3xl:grid-cols-3">
      {items.map((t) => (
        <li key={t.latin}>
          <button type="button" onClick={() => onPick(t)} className="flex w-full items-center gap-3 rounded-lg border border-line p-1.5 text-left hover:bg-wash">
            <Thumb src={t.thumb} name={t.name ?? t.latin} size={48} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold leading-tight">{t.name ?? t.latin}</span>
              <span className="block truncate text-[12px] text-soft">{t.name && <><i>{t.latin}</i> · </>}{sub(t)}</span>
            </span>
            {t.hz ? <span className="shrink-0 pr-1.5 text-[13px] font-bold tabular-nums" style={{ color: ZONES[zoneOf(t.hz)].color }}>{fmt(t.hz)}</span> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}
