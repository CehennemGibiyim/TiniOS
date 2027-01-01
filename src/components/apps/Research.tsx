"use client";
import { useEffect, useState } from "react";
import type { Affected, Organism } from "@/lib/types";
import { count, short, ZONES, zoneOf } from "@/lib/freq";
import { EFFECT, Evidence, Loading, Seg, Thumb } from "../bits";
import { useOs } from "../os/context";
import { ARASTIRMA_PANELI_BASLIGI, GORUNUM_ETIKETI, VERI_HARITASI_SECENEGI, DIGER_CANLILARA_SECENEGI, TUM_ETKI_YOLLARI_SECENEGI, DOGRUDAN_DINLEYEREK_SECENEGI, DOLAYLI_SECENEGI, UYARI_SECENEGI, BILIMSEL_SECENEGI, YOK_SECENEGI, TUM_ETKILER_SECENEGI, YARAR_GORENLER_SECENEGI, ZARAR_GORENLER_SECENEGI, TEPKI_VERENLER_SECENEGI, KANIT_NOTU, KANIT_DUZEYLERI_METNI, ETKI_BULUNAMADI_METNI, VERI_HARITASI_ACIKLAMASI, KURESEL_SAYILAR_YUKLENIYOR_METNI, ALEM_ETIKETI, TUR_ADI_ETIKETI, SESLI_TUR_ETIKETI, HER_1000_TURDEN_DINLENEN_ETIKETI, ARSIVDE_ETIKETI, ACILABILEN_TUR_ADI_ETIKETI, GBIF_OMURGA_ETIKETI, SES_KAYDI_OLAN_TUR_ETIKETI, INATURALIST_ETIKETI, ATLASTA_OLCULEN_TUR_ETIKETI, KAYITLARDAN_OTOMATIK_OLCUM_ETIKETI, KAYNAKLARIYLA_ISLENEN_ETIKETI, TINIos_ARSIVI_ETIKETI, CUBUK_NOTU_ILK, TARIH_ALINDI_NOTU, HENUZ_ADI_KONMAMIS_ILK, MIKROP_NOT_ORAT, TAHMIN_NOT_SON, BOSLUGU_KAPAT_METNI, YASAM_AGACINI_GEZ_METNI, KENDINIZ_DINLEYIN_METNI, ETKILENEN_CANLI_ARA_ETIKETI, ETKILENEN_CANLI_ARA_YER_TUTUCU, ETKI_TURU_ETIKETI, ETKI_YOLU_ETIKETI, INSANA_FAYDASI_ETIKETI, YENIDEN_DENE_METNI } from "@/lib/mode";
import { norm } from "./search";

const kingdomOf = (o: Organism) => {
  if (o.group === "Bitki") return "Bitkiler";
  if (o.group === "Mantar") return "Mantarlar";
  if (o.group !== "Mikroorganizma") return "Hayvanlar";
  const genus = o.latin.split(" ")[0];
  return { Escherichia: "Bakteriler", Vibrio: "Bakteriler", Halobacterium: "Arkeler", Chlamydomonas: "Bitkiler", Paramecium: "Kromistler" }[genus] ?? "Protozoalar";
};
const link = (id: string, text: string) => <a className="link" href={`https://doi.org/${id}`} target="_blank" rel="noreferrer">{text}</a>;

export function Research() {
  const os = useOs();
  const [tab, setTab] = useState<"veri" | "insan" | "canli">("veri");
  const [path, setPath] = useState("");
  const [effect, setEffect] = useState<Affected["effect"] | "">("");
  const [q, setQ] = useState("");
  const { loadStats } = os;
  useEffect(() => {
    loadStats();
  }, [loadStats]);
  const human = os.organisms.filter((o) => !path || o.humanPath === path).sort((a, b) => b.humanLevel - a.humanLevel || a.peak - b.peak);
  const lq = norm(q.trim());
  const links = os.organisms.flatMap((o) => o.affected.map((a) => ({ o, a }))).filter(({ o, a }) => (!effect || a.effect === effect) && (!lq || norm(`${o.name} ${a.who} ${a.text}`).includes(lq)));
  const open = (o: Organism) => os.show({ kind: "arsiv", slug: o.slug });

  return (
    <div className="p-4 @3xl:p-6">
      <h2 className="text-[26px] font-bold leading-tight">{ARASTIRMA_PANELI_BASLIGI}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <Seg label={GORUNUM_ETIKETI} value={tab} onChange={setTab} options={[{ id: "veri", label: VERI_HARITASI_SECENEGI }, { id: "insan", label: INSANA_FAYDASI_ETIKETI }, { id: "canli", label: DIGER_CANLILARA_SECENEGI }]} />
        {tab === "insan" && (
          <select className="field w-auto!" value={path} onChange={(e) => setPath(e.target.value)} aria-label={ETKI_YOLU_ETIKETI}>
            <option value="">{TUM_ETKI_YOLLARI_SECENEGI}</option><option value="doğrudan">{DOGRUDAN_DINLEYEREK_SECENEGI}</option><option value="dolaylı">{DOLAYLI_SECENEGI}</option><option value="uyarı">{UYARI_SECENEGI}</option><option value="bilimsel">{BILIMSEL_SECENEGI}</option><option value="yok">{YOK_SECENEGI}</option>
          </select>
        )}
        {tab === "canli" && (
          <>
            <select className="field w-auto!" value={effect} onChange={(e) => setEffect(e.target.value as Affected["effect"] | "")} aria-label={ETKI_TURU_ETIKETI}>
              <option value="">{TUM_ETKILER_SECENEGI}</option><option value="fayda">{YARAR_GORENLER_SECENEGI}</option><option value="zarar">{ZARAR_GORENLER_SECENEGI}</option><option value="bilgi">{TEPKI_VERENLER_SECENEGI}</option>
            </select>
            <input type="search" className="field w-52!" value={q} onChange={(e) => setQ(e.target.value)} placeholder={ETKILENEN_CANLI_ARA_YER_TUTUCU} aria-label={ETKILENEN_CANLI_ARA_ETIKETI} />
          </>
        )}
      </div>

      {tab === "veri" && <DataMap />}

      {tab === "insan" && (
        <>
          <p className="mt-3 text-[14px]">{KANIT_NOTU} <button type="button" className="link" onClick={() => os.open("yontem")}>{KANIT_DUZEYLERI_METNI}</button></p>
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {human.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => open(o)} className="grid w-full grid-cols-[48px_minmax(0,1fr)] items-center gap-x-4 gap-y-1 py-3 text-left hover:bg-wash @3xl:grid-cols-[48px_210px_minmax(0,1fr)_170px]">
                  <Thumb src={o.thumb} name={o.name} size={48} hz={o.peak} />
                  <span><span className="block font-semibold leading-tight">{o.name}</span><span className="text-[13px] font-medium tabular-nums" style={{ color: ZONES[zoneOf(o.peak)].color }}>{short(o)}</span></span>
                  <span className="col-start-2 @3xl:col-start-auto">{o.humanTitle}{o.humanPath !== "yok" && <span className="block text-[13px] text-soft">Etki yolu: {o.humanPath}</span>}</span>
                  <span className="col-start-2 @3xl:col-start-auto"><Evidence level={o.humanLevel} /></span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === "canli" &&
        (links.length ? (
          <ul className="mt-4 divide-y divide-line border-t border-line">
            {links.map(({ o, a }) => (
              <li key={`${o.id}-${a.who}-${a.text}`} className="grid gap-x-5 gap-y-1.5 py-3 @3xl:grid-cols-[230px_110px_minmax(0,1fr)] @3xl:items-center">
                <button type="button" onClick={() => open(o)} className="flex items-center gap-3 text-left hover:underline"><Thumb src={o.thumb} name={o.name} size={40} hz={o.peak} /><span><span className="block font-semibold leading-tight">{o.name}</span><span className="text-[13px] tabular-nums text-soft">{short(o)}</span></span></button>
                <span><span className={`inline-block rounded px-1.5 py-0.5 text-[12px] font-semibold ${EFFECT[a.effect].cls}`}>{EFFECT[a.effect].label}</span></span>
                <span><b className="font-semibold">{a.who}:</b> {a.text}</span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-6">{ETKI_BULUNAMADI_METNI}</p>)}
    </div>
  );
}

function DataMap() {
  const os = useOs();
  const s = os.stats;
  const mine = os.organisms.filter((o) => !o.own);
  return (
    <div className="mt-4 grid gap-5">
      <p className="max-w-[68ch]">{VERI_HARITASI_ACIKLAMASI}</p>
      {!s ? (
        os.statsError ? (
          <div className="grid justify-items-start gap-2"><p role="alert">{os.statsError}</p><button type="button" className="btn" onClick={os.loadStats}>{YENIDEN_DENE_METNI}</button></div>
        ) : <Loading text={KURESEL_SAYILAR_YUKLENIYOR_METNI} />
      ) : (
        <>
          <dl className="grid gap-3 @xl:grid-cols-2 @4xl:grid-cols-4">
            {([[ACILABILEN_TUR_ADI_ETIKETI, s.known, GBIF_OMURGA_ETIKETI], [SES_KAYDI_OLAN_TUR_ETIKETI, s.recorded, INATURALIST_ETIKETI], [ATLASTA_OLCULEN_TUR_ETIKETI, s.measured ?? 0, KAYITLARDAN_OTOMATIK_OLCUM_ETIKETI], [KAYNAKLARIYLA_ISLENEN_ETIKETI, mine.length, TINIos_ARSIVI_ETIKETI]] as const).map(([label, n, src]) => (
              <div key={label} className="rounded-xl bg-ink p-4 text-white">
                <dt className="text-[13px] text-white/85">{label}</dt>
                <dd className="text-[30px] font-bold leading-tight tabular-nums">{count(n)}</dd>
                <dd className="text-[12px] text-white/75">{src}</dd>
              </div>
            ))}
          </dl>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[14px]">
              <thead className="text-[12px] text-soft">
                <tr><th className="py-2 font-semibold">{ALEM_ETIKETI}</th><th className="py-2 text-right font-semibold">{TUR_ADI_ETIKETI}</th><th className="py-2 text-right font-semibold">{SESLI_TUR_ETIKETI}</th><th className="py-2 pl-4 font-semibold">{HER_1000_TURDEN_DINLENEN_ETIKETI}</th><th className="py-2 text-right font-semibold">{ARSIVDE_ETIKETI}</th></tr>
              </thead>
              <tbody className="divide-y divide-line border-y border-line">
                {s.kingdoms.map((k) => {
                  const per = (k.recorded / k.known) * 1000;
                  return (
                    <tr key={k.name}>
                      <th className="py-2.5 font-semibold">{k.name}</th>
                      <td className="py-2.5 text-right tabular-nums">{count(k.known)}</td>
                      <td className="py-2.5 text-right tabular-nums">{count(k.recorded)}</td>
                      <td className="py-2.5 pl-4">
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-28 rounded-full bg-wash" aria-hidden="true"><span className="block h-full rounded-full bg-needle" style={{ width: `${per ? Math.max(3, Math.min(100, per * 10)) : 0}%` }} /></span>
                          <span className="tabular-nums">{per.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}</span>
                        </span>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{mine.filter((o) => kingdomOf(o) === k.name).length}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[12px] text-soft">{CUBUK_NOTU_ILK} {new Date(s.at).toLocaleDateString("tr-TR")} {TARIH_ALINDI_NOTU}</p>
        </>
      )}
      <p className="max-w-[68ch] text-[14px]">{HENUZ_ADI_KONMAMIS_ILK}{link("10.1371/journal.pbio.1001127", "Mora 2011")}{MIKROP_NOT_ORAT}{link("10.1073/pnas.1521291113", "Locey ve Lennon 2016")}{TAHMIN_NOT_SON}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={() => os.open("atlas")}>{BOSLUGU_KAPAT_METNI}</button>
        <button type="button" className="btn btn-line" onClick={() => os.open("agac")}>{YASAM_AGACINI_GEZ_METNI}</button>
        <button type="button" className="btn btn-line" onClick={() => os.open("istasyon")}>{KENDINIZ_DINLEYIN_METNI}</button>
      </div>
    </div>
  );
}
