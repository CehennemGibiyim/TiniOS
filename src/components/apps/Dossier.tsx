"use client";
import { apiFetch } from "@/lib/localApi";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Dossier as Data, Selection, WorldSound } from "@/lib/types";
import { count, fmt, hzParts, RANKS, stretch, ZONES, zoneOf } from "@/lib/freq";
import { searchBand } from "@/lib/bands";
import { factsFor } from "@/lib/knowledge";
import lineages from "@/data/lineage.json";
import { measure, type Measure } from "@/lib/analyse";
import { loadUrl, playBuffer, stop, useAudio } from "@/lib/audio";
import { proxied } from "@/lib/media-hosts";
import { Icon, Loading, Seg } from "../bits";
import { Portrait } from "../viz/Portrait";
import { Spectrogram } from "../viz/Spectrogram";
import { refOf, useOs } from "../os/context";
import { BELGESELLER_BASLIGI, BOLGESINDE_ETIKETI, KART_URETILIYOR_METNI, PAYLASIM_KARTI_INDIR_METNI, ARSIV_ISLENMIS_DEGER_ETIKETI, FREKANS_ATLASI_OLCUMU_BASLIGI, KAYIT_OLCUM_NOTU, KAYITTAN_OTOMATIK_OLCUM_ETIKETI, tekKayitOlcuMetni, SES_KAYDI_YOK_NOTU, BITKI_MANTAR_NOTU, DUNYADAN_KAYITLAR_BASLIGI, FOTO_LISANS_NOTU, FOTOGRAF_ETIKETI, FOTOGRAF_IKI_NOKTA_ETIKETI, FREKANS_PORTRESI_NOTU, FREKANS_PORTRESI_SECENEGI, GORUNUM_ETIKETI, KORUMA_DURUMU_ETIKETI, PORTRE_NOTR_NOTU, gozlemMetni, YASAM_AGACINA_DON_METNI, ARSIVDE_ISLENDI_ETIKETI, ARSIV_DOSYASINI_AC_METNI, KAYIT_COZULEMEDI_METNI, KAYITTA_SES_YOK_METNI, ULTRASONIK_KAYIT_NOTU, BASKIN_FREKANS_ETIKETI, EN_GUCLU_FREKANS_ETIKETI, ARASINDA_DOLASIYOR_ETIKETI, SES_ARKA_PLAN_NOTU, OLCUMU_KAYDET_METNI, TEK_FREKANSI_YOK_METNI, OLCULUYOR_METNI, FREKANS_VERISI_YOK_METNI, GRUP_NOTU_METNI, GUVENILIR_OLCUM_YOK_METNI, ISTASYONU_AC_METNI, AKRABALARINDAN_BILINENLER_BASLIGI, AKRABA_BULGULAR_NOTU, INSAN_FAYDA_YOK_NOTU, ANSIKLOPEDI_OZETI_BASLIGI, VIKIPEDI_DE_OKU_METNI, KAYIT_INDIRILIYOR_METNI, TUR_METNI, BU_GRUPTAN_FREKANSI_ISLENENLER_BASLIGI, FREKANS_ETIKETI, GOZLEM_KAYDINI_AC_ETIKETI, INSANA_FAYDASI_ETIKETI, KAYITLAR_ETIKETI, SECILI_KAYDIN_ANALIZI_ETIKETI, SINIFLANDIRMA_ETIKETI, YENIDEN_DENE_METNI, yolda } from "@/lib/mode";
import { PaylasQR } from "./Paylas";
import { kartDosyaAdi, kartOlustur } from "@/lib/kart";
import { FavButton, Literature, Notes, RangeBar, YakinCanlilar } from "./parts";
import { Members, membersOf } from "./Members";
import { SesliAnlatim } from "./SesliAnlatim";
import { dunyaAnlatimi } from "@/lib/anlatim";

const SPECIES = ["species", "subspecies", "variety", "form", "hybrid"];
const MAIN = ["kingdom", "phylum", "class", "order", "family", "genus"];
type Result = Measure | "yok" | "hata" | "ultra";
const sureOf = (r: Result | undefined): r is Measure => typeof r === "object" && r.sure;

export function Dossier({ sel }: { sel: Extract<Selection, { kind: "dunya" }> }) {
  const os = useOs();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const query = sel.id ? `id=${sel.id}` : `latin=${encodeURIComponent(sel.latin ?? "")}`;

  useEffect(() => {
    let dead = false;
    const run = async () => {
      try {
        const r = await apiFetch(`/api/yasam/tur?${query}`);
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        if (!dead) setData(d);
      } catch (e) {
        if (!dead) setError((e as Error).message || "Dosya açılamadı.");
      }
    };
    void run();
    return () => {
      dead = true;
    };
  }, [query, retry]);

  if (error)
    return (
      <div className="grid justify-items-start gap-3 p-6">
        <h2 className="text-[22px] font-bold">{sel.label ?? sel.latin ?? TUR_METNI}</h2>
        <p role="alert" className="max-w-[60ch]">{error}</p>
        <div className="flex gap-2">
          <button type="button" className="btn" onClick={() => { setError(null); setRetry((n) => n + 1); }}>{YENIDEN_DENE_METNI}</button>
          <button type="button" className="btn btn-line" onClick={() => os.open("agac")}>{YASAM_AGACINA_DON_METNI}</button>
        </div>
      </div>
    );
  if (!data) return <div className="p-6"><Loading text={`${sel.label ?? sel.latin ?? TUR_METNI} için küresel veriler toplanıyor…`} /></div>;
  return <Body d={data} untitled={!sel.label ? sel : null} />;
}

function Body({ d, untitled }: { d: Data; untitled: Extract<Selection, { kind: "dunya" }> | null }) {
  const os = useOs();
  const { show } = os;
  // bağlantıyla açılan dosyada pencere başlığına tür adını yaz
  useEffect(() => {
    if (untitled) show({ ...untitled, label: d.name ?? d.latin }, { stay: true });
  }, [untitled, d, show]);
  const au = useAudio();
  const lineage = useMemo(() => [...d.path.map((p) => p.latin), d.latin], [d]);
  const facts = useMemo(() => factsFor(lineage), [lineage]);
  const curated = os.organisms.find((o) => !o.own && o.latin.toLowerCase() === d.latin.toLowerCase());
  const notOwnVoice = d.iconic === "Plantae" || d.iconic === "Fungi";
  const band = useMemo(() => searchBand(lineage), [lineage]);

  const [view, setView] = useState<"portre" | "foto">("portre");
  const [picked, setPicked] = useState<WorldSound | null>(d.sounds[0] ?? null);
  const [results, setResults] = useState<Record<string, Result>>({});
  const result = picked ? results[picked.url] : undefined;

  const analyse = useCallback(
    async (s: WorldSound) => {
      let value: Result;
      try {
        const buffer = await loadUrl(proxied(s.url));
        value = buffer.sampleRate < band.minRate ? "ultra" : (measure(buffer, band.minHz, band.steady) ?? "yok");
      } catch {
        value = "hata";
      }
      setResults((r) => ({ ...r, [s.url]: value }));
    },
    [band],
  );
  const species = SPECIES.includes(d.rank);
  /** Başlıktaki değer yalnızca tür düzeyinde, canlının kendi sesi olabilecek kayıtlardan alınır. */
  const eligible = species && !notOwnVoice && !curated && !d.atlas;
  const candidates = eligible ? d.sounds.slice(0, 3) : [];
  const headline = eligible ? [picked, ...candidates].map((s) => (s ? results[s.url] : undefined)).find(sureOf) : undefined;
  const next = picked && result === undefined ? picked : headline ? undefined : candidates.find((s) => results[s.url] === undefined);
  useEffect(() => {
    if (!next) return;
    const t = setTimeout(() => void analyse(next), 50);
    return () => clearTimeout(t);
  }, [next, analyse]);

  const measured = typeof result === "object" ? result : null;
  const fromRecording = headline ?? null;
  const relative = facts.find((f) => f.range);
  const members = useMemo(() => membersOf(os.organisms, d.latin, lineages), [os.organisms, d.latin]);
  const hz = curated?.peak ?? d.atlas?.peak ?? fromRecording?.peak ?? (relative ? Math.sqrt(relative.range![0] * relative.range![1]) : null);
  const z = hz ? ZONES[zoneOf(hz)] : null;
  const ref = curated ? `o:${curated.slug}` : refOf(d);
  const title = d.name ?? d.latin;
  const [kartBusy, setKartBusy] = useState(false);
  const kartIndir = async () => {
    if (kartBusy) return;
    setKartBusy(true);
    try {
      const url = await kartOlustur({ ad: title, latin: d.latin, hz, bolgeEtiketi: hz != null ? `${ZONES[zoneOf(hz)].label} ${BOLGESINDE_ETIKETI}` : null, fotoUrl: d.image ?? null, renk: hz != null ? ZONES[zoneOf(hz)].color : undefined });
      const a = document.createElement("a");
      a.href = url;
      a.download = kartDosyaAdi(curated?.slug ?? d.latin ?? title);
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      // Kart üretilemezse sessizce geçilir.
    } finally {
      setKartBusy(false);
    }
  };
  const playKey = picked ? `dunya:${picked.url}` : "";
  const image = d.image && d.portraitOk ? proxied(d.image) : null;

  const play = (s: WorldSound) => {
    setPicked(s);
    if (au.key === `dunya:${s.url}`) return stop();
    void playBuffer(`dunya:${s.url}`, s.species ?? title, null, () => loadUrl(proxied(s.url)), 1, proxied(s.url));
  };

  return (
    <article className="mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-7 p-4 pb-8 @3xl:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] @3xl:p-6">
      <header className="flex items-start gap-3 @3xl:col-span-2">
        <div className="min-w-0 flex-1">
          <nav aria-label={SINIFLANDIRMA_ETIKETI} className="mb-2 flex flex-wrap items-center gap-x-1 text-[12px] text-soft">
            {d.path.filter((p) => MAIN.includes(p.rank)).map((p) => (
              <span key={p.latin} className="flex items-center gap-1">
                {p.id ? (
                  <button type="button" className="hover:text-ink hover:underline" onClick={() => os.show({ kind: "dunya", id: p.id!, label: p.name ?? p.latin })} title={RANKS[p.rank]}>{p.name ?? p.latin}</button>
                ) : <span title={RANKS[p.rank]}>{p.latin}</span>}
                <span aria-hidden="true">›</span>
              </span>
            ))}
          </nav>
          <h2 className="text-balance text-[30px] font-bold leading-[1.1] @3xl:text-[40px]" style={{ fontStretch: stretch(hz ?? 400) }}>{title}</h2>
          <p className="mt-1 text-soft">
            <i>{d.latin}</i> · {RANKS[d.rank] ?? d.rank}
            {d.status && <> · {KORUMA_DURUMU_ETIKETI} {d.status}</>}
            {d.observations != null && <> · {gozlemMetni(count(d.observations))}</>}
          </p>
        </div>
        <button
          type="button"
          className="btn bg-needle! shrink-0 hover:bg-[#b92f0f]!"
          onClick={() => os.openDocumentary(d.id ? { kind: "dunya", id: d.id, label: title } : { kind: "dunya", latin: d.latin, label: title })}
        >
          <Icon name="play" size={14} fill /> {BELGESELLER_BASLIGI}
        </button>
        <SesliAnlatim metin={dunyaAnlatimi({ ad: title, latin: d.latin, hz, durum: d.status, gozlem: d.observations })} />
        <PaylasQR baslik={title} url={`${window.location.origin}${yolda(d.id ? `/?tur=${d.id}` : `/?ad=${encodeURIComponent(d.latin)}`)}`} />
        <button type="button" className="btn btn-line" onClick={() => void kartIndir()} disabled={kartBusy}>{kartBusy ? KART_URETILIYOR_METNI : PAYLASIM_KARTI_INDIR_METNI}</button>
        <FavButton fav={{ ref, label: title, latin: d.latin, thumb: d.image }} />
      </header>

      {curated && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-wash p-4 @3xl:col-span-2">
          <p className="min-w-0 flex-1 basis-64">{ARSIVDE_ISLENDI_ETIKETI} <b>{curated.name}</b>.</p>
          <button type="button" className="btn" onClick={() => os.show({ kind: "arsiv", slug: curated.slug })}>{ARSIV_DOSYASINI_AC_METNI}</button>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-4">
        <figure>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg" style={{ background: z?.tint ?? "#e6ece8" }}>
            {d.image && (view === "foto" || !d.portraitOk) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={proxied(d.image)} alt={title} className="size-full object-cover" onError={() => setView("portre")} />
            ) : (
              <Portrait id={`dunya:${d.latin}:${Math.round(hz ?? 0)}`} image={image} hz={hz} on={au.key === playKey} label={title} />
            )}
          </div>
          <figcaption className="mt-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <p className="min-w-0 flex-1 basis-52 text-[12px] leading-snug text-soft">
              {d.image && !d.portraitOk ? FOTO_LISANS_NOTU : view === "portre" ? (hz ? FREKANS_PORTRESI_NOTU : PORTRE_NOTR_NOTU) : ""}
              {d.imageCredit && <>{FOTOGRAF_IKI_NOKTA_ETIKETI} {d.imageCredit}</>}
            </p>
            {d.image && d.portraitOk && (
              <Seg label={GORUNUM_ETIKETI} value={view} onChange={setView} options={[{ id: "portre", label: FREKANS_PORTRESI_SECENEGI }, { id: "foto", label: FOTOGRAF_ETIKETI }]} />
            )}
          </figcaption>
        </figure>

        <section aria-label={KAYITLAR_ETIKETI}>
          <h3 className="text-[19px] font-bold">{DUNYADAN_KAYITLAR_BASLIGI} {d.sounds.length > 0 && <span className="font-medium text-soft">({d.sounds.length})</span>}</h3>
          {notOwnVoice && d.sounds.length > 0 && <p className="mt-1 rounded-md bg-[#faeadb] px-3 py-2 text-[13px]">{BITKI_MANTAR_NOTU}</p>}
          {d.sounds.length ? (
            <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto rounded-lg border border-line">
              {d.sounds.map((s) => {
                const on = au.key === `dunya:${s.url}`;
                return (
                  <li key={s.url} className={`flex items-center gap-2 p-1.5 ${picked?.url === s.url ? "bg-wash" : ""}`}>
                    <button type="button" onClick={() => play(s)} aria-label={on ? "Kaydı durdur" : "Kaydı çal"} className={`grid size-10 shrink-0 place-items-center rounded-full ${on ? "bg-needle text-white" : "bg-ink text-white"}`}>
                      <Icon name={on ? "stop" : "play"} size={15} fill />
                    </button>
                    <button type="button" onClick={() => setPicked(s)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-[13px] font-semibold">{s.species ?? title}</span>
                      <span className="block truncate text-[12px] text-soft">{[s.date, s.place].filter(Boolean).join(" · ") || "Yer belirtilmemiş"}</span>
                      <span className="block truncate text-[11px] text-soft">{s.credit} · {s.license}</span>
                    </button>
                    <a href={s.page} target="_blank" rel="noreferrer" aria-label={GOZLEM_KAYDINI_AC_ETIKETI} className="grid size-9 shrink-0 place-items-center rounded hover:bg-wash"><Icon name="link" size={15} /></a>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-1 max-w-[60ch]">{SES_KAYDI_YOK_NOTU}</p>
          )}
          {au.error && <p role="alert" className="mt-2 rounded-md bg-[#fbdcd3] px-3 py-2 text-[13px]">{au.error}</p>}
        </section>

        {picked && (
          <section aria-label={SECILI_KAYDIN_ANALIZI_ETIKETI} className="grid grid-cols-[minmax(0,1fr)] gap-3">
            <Spectrogram id={picked.url} load={() => loadUrl(proxied(picked.url))} color={measured ? ZONES[zoneOf(measured.peak)].color : "#10231a"} playing={au.key === playKey && !au.loading} />
            {result === undefined && <Loading text={KAYIT_INDIRILIYOR_METNI} />}
            {result === "hata" && <p className="text-[13px]">{KAYIT_COZULEMEDI_METNI}</p>}
            {result === "yok" && <p className="text-[13px]">{KAYITTA_SES_YOK_METNI}</p>}
            {result === "ultra" && <p className="text-[13px]">{ULTRASONIK_KAYIT_NOTU}</p>}
            {measured && (
              <div className="flex flex-wrap items-center gap-3">
                <p className="min-w-0 flex-1 basis-56 text-[13px]">
                  {measured.sure ? BASKIN_FREKANS_ETIKETI : EN_GUCLU_FREKANS_ETIKETI} <b>{fmt(measured.peak)}</b>; ses {fmt(measured.low)} – {fmt(measured.high)}{ARASINDA_DOLASIYOR_ETIKETI}
                  {!measured.sure && SES_ARKA_PLAN_NOTU}
                </p>
                <button type="button" className="btn btn-line" onClick={() => os.saveMeasurement({ ref, label: title, peak: measured.peak, low: measured.low, high: measured.high, source: "kayit", spectrum: measured.spectrum })}>{OLCUMU_KAYDET_METNI}</button>
              </div>
            )}
          </section>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-8">
        <section aria-label={FREKANS_ETIKETI}>
          {curated ? (
            <Headline value={curated.peak} label={ARSIV_ISLENMIS_DEGER_ETIKETI} note={curated.basis} />
          ) : d.atlas ? (
            <>
              <Headline value={d.atlas.peak} label={FREKANS_ATLASI_OLCUMU_BASLIGI} note={tekKayitOlcuMetni(d.atlas.credit, d.atlas.license)} />
              <div className="mt-4"><RangeBar min={d.atlas.low} max={d.atlas.high} color={z!.color} /></div>
            </>
          ) : fromRecording ? (
            <>
              <Headline value={fromRecording.peak} label={KAYITTAN_OTOMATIK_OLCUM_ETIKETI} note={KAYIT_OLCUM_NOTU} />
              <div className="mt-4"><RangeBar min={fromRecording.low} max={fromRecording.high} color={z!.color} /></div>
            </>
          ) : relative ? (
            <>
              <p className="text-[44px] font-bold leading-none tabular-nums" style={{ color: z!.color, fontStretch: stretch(hz!) }}>{fmt(relative.range![0])} – {fmt(relative.range![1])}</p>
              <p className="mt-2 text-[14px] font-semibold">{species ? "Akrabalarında bilinen aralık" : "Bu grubun bazı üyelerinde bilinen aralık"}. <span className="font-normal">{species ? "Bu tür için ölçülmedi." : "Bütün üyeler için geçerli değildir."}</span></p>
              <div className="mt-4"><RangeBar min={relative.range![0]} max={relative.range![1]} color={z!.color} /></div>
            </>
          ) : (
            <>
              <p className="text-[34px] font-bold leading-tight">{!species ? TEK_FREKANSI_YOK_METNI : next ? OLCULUYOR_METNI : FREKANS_VERISI_YOK_METNI}</p>
              <p className="mt-2 max-w-[60ch] text-[14px]">{!species ? GRUP_NOTU_METNI : GUVENILIR_OLCUM_YOK_METNI}</p>
              {species && <button type="button" className="btn mt-3" onClick={() => os.open("istasyon")}>{ISTASYONU_AC_METNI}</button>}
            </>
          )}
        </section>

        {members.length > 0 && <Members title={BU_GRUPTAN_FREKANSI_ISLENENLER_BASLIGI} list={members} />}

        {hz !== null && <YakinCanlilar peak={hz} haricSlug={curated?.slug} />}

        {facts.length > 0 && (
          <section>
            <h3 className="text-[19px] font-bold">{AKRABALARINDAN_BILINENLER_BASLIGI}</h3>
            <p className="text-[13px] text-soft">{AKRABA_BULGULAR_NOTU}</p>
            <ul className="mt-1 divide-y divide-line">
              {facts.map((f) => (
                <li key={f.title} className="py-3">
                  <p className="font-semibold">{f.title}</p>
                  <p className="mt-0.5 max-w-[62ch]">{f.text}</p>
                  <a className="link text-[13px]" href={f.source.url} target="_blank" rel="noreferrer">{f.source.title}</a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h3 className="text-[19px] font-bold">{INSANA_FAYDASI_ETIKETI}</h3>
          <p className="mt-1 max-w-[62ch]">{curated ? <>{curated.humanTitle}. {curated.humanText}</> : INSAN_FAYDA_YOK_NOTU}</p>
        </section>

        {d.summary && (
          <section>
            <h3 className="text-[19px] font-bold">{ANSIKLOPEDI_OZETI_BASLIGI}</h3>
            <p className="mt-1 line-clamp-6 max-w-[62ch]">{d.summary}</p>
            {d.wikipedia && <a className="link text-[13px]" href={d.wikipedia} target="_blank" rel="noreferrer">{VIKIPEDI_DE_OKU_METNI}</a>}
          </section>
        )}

        <Literature latin={d.latin} sources={[{ title: `${d.source} kaydı`, url: d.page }]} />
        <Notes refKey={ref} label={title} />
      </div>
    </article>
  );
}

function Headline({ value, label, note }: { value: number; label: string; note: string }) {
  const [num, unit] = hzParts(value);
  const z = ZONES[zoneOf(value)];
  return (
    <>
      <p className="flex items-baseline gap-x-2 font-bold leading-none tabular-nums" style={{ fontStretch: stretch(value), color: z.color }}>
        <span className="text-[72px] tracking-[-0.02em] @3xl:text-[92px]">{num}</span><span className="text-[28px]">{unit}</span>
      </p>
      <p className="mt-2 text-[14px] font-semibold">{label}. <span className="font-normal">{z.label}.</span></p>
      {note && <p className="mt-1 max-w-[60ch] text-[13px] text-soft">{note}</p>}
    </>
  );
}
