"use client";
import { useState } from "react";
import type { Organism, SoundKind } from "@/lib/types";
import { fmt, fmtRange, heardNote, hzParts, SIGNALS, stretch, ZONES, zoneOf } from "@/lib/freq";
import { getBuffer, playOrganism, stop, useAudio } from "@/lib/audio";
import { EFFECT, Evidence, Icon, Seg } from "../bits";
import { useResolvedImage } from "@/lib/medya-remote";
import { HARITADA_GOSTER_METNI, canliHaritaEtiketi } from "@/lib/harita";
import { Portrait } from "../viz/Portrait";
import { Spectrogram } from "../viz/Spectrogram";
import { useOs } from "../os/context";
import { DINLE_ETIKETI, FREKANS_ETIKETI, SES_INDIR_BASLIK_METNI, yolda } from "@/lib/mode";
import { PaylasQR } from "./Paylas";
import { FavButton, Literature, Notes, RangeBar, YakinCanlilar } from "./parts";
import { SesliAnlatim } from "./SesliAnlatim";
import { canliAnlatimi } from "@/lib/anlatim";
import { dinlemeSayisi } from "@/lib/dinleme";

export function Creature({ o }: { o: Organism }) {
  const os = useOs();
  const [view, setView] = useState<"portre" | "foto">("portre");
  const [kind, setKind] = useState<SoundKind>(o.recording ? "kayit" : "model");
  const [ask, setAsk] = useState(false);
  const au = useAudio();
  const z = ZONES[zoneOf(o.peak)];
  const playing = au.key === `${kind}:${o.slug}`;
  const sounding = !!au.key?.endsWith(`:${o.slug}`);
  const [num, unit] = hzParts(o.peak);
  // Yerel fotoğraf dosyası yoksa aynı canlının fotoğrafı kaynağından getirilir.
  const foto = useResolvedImage(o.image, o.imagePage, o.name);
  const kinds: { id: SoundKind; label: string }[] = [...(o.recording ? [{ id: "kayit" as const, label: "Gerçek kayıt" }] : []), { id: "model", label: "Ses modeli" }, { id: "ton", label: "Saf ton" }];

  return (
    <article className="mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-7 p-4 pb-8 @3xl:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] @3xl:p-6">
      <header className="flex items-start gap-3 @3xl:col-span-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-balance text-[30px] font-bold leading-[1.1] @3xl:text-[40px]" style={{ fontStretch: stretch(o.peak) }}>{o.name}</h2>
          <p className="mt-1 text-soft"><i>{o.latin}</i>{o.latin && " · "}{o.group} · {o.habitat}</p>
        </div>
        <button type="button" className="btn bg-needle! shrink-0 hover:bg-[#b92f0f]!" onClick={() => os.openDocumentary({ kind: "arsiv", slug: o.slug, label: o.name })}>
          <Icon name="play" size={14} fill /> Belgeseller
        </button>
        <SesliAnlatim metin={canliAnlatimi(o)} />
        <PaylasQR baslik={o.name} url={`${window.location.origin}${yolda(`/?canli=${o.slug}`)}`} />
        <FavButton fav={{ ref: `o:${o.slug}`, label: o.name, latin: o.latin, thumb: o.thumb }} />
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-4">
        <figure>
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg" style={{ background: z.tint }}>
            {view === "portre" || !o.image || foto.broken ? (
              <Portrait id={o.slug} image={foto.src} hz={o.peak} on={sounding} label={o.name} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto.src ?? undefined} alt={o.name} className="size-full object-cover" onError={foto.onError} />
            )}
          </div>
          <figcaption className="mt-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <p className="min-w-0 flex-1 basis-52 text-[12px] leading-snug text-soft">
              {view === "portre" || !o.image ? "Çizgilerin sıklığı frekansı izler: tizleştikçe dalgalar sıklaşır. Ses çalarken portre titreşir. " : ""}
              {o.imageCredit && <>Fotoğraf: <a className="link" href={o.imagePage ?? undefined} target="_blank" rel="noreferrer">{o.imageCredit}</a></>}
            </p>
            {o.image && <Seg label="Görünüm" value={view} onChange={setView} options={[{ id: "portre", label: "Frekans portresi" }, { id: "foto", label: "Fotoğraf" }]} />}
          </figcaption>
        </figure>

        <section aria-label={DINLE_ETIKETI} className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <Seg label="Ses türü" value={kind} options={kinds} onChange={(k) => { setKind(k); if (sounding) playOrganism(o, k); }} />
          <div className="flex items-center gap-3">
            <button type="button" className="btn bg-needle! hover:bg-[#b92f0f]!" onClick={() => (playing ? stop() : playOrganism(o, kind))}>
              <Icon name={playing ? "stop" : "play"} size={16} fill /> {playing ? (au.loading ? "Yükleniyor" : "Durdur") : "Dinle"}
            </button>
            {o.recording && (
              <a className="btn btn-line" href={yolda(o.recording.url)} download={`${o.slug}.mp3`} title={SES_INDIR_BASLIK_METNI}>
                Sesi indir
              </a>
            )}
            <p className="flex-1 text-[13px] leading-snug">{heardNote(o, kind)}</p>
          </div>
          {dinlemeSayisi(o.slug) > 0 && <p className="text-[12px] text-soft">Bu canlıyı {dinlemeSayisi(o.slug)} kez dinlediniz.</p>}
          {au.error && <p role="alert" className="rounded-md bg-[#fbdcd3] px-3 py-2 text-[13px]">{au.error}</p>}
          <Spectrogram
            id={`${o.slug}:${kind}`}
            load={kind === "ton" ? null : () => getBuffer(o, kind)}
            toneHz={o.peak}
            color={z.color}
            scale={kind === "kayit" ? (o.recording?.scale ?? 1) : kind === "model" ? o.synth.shift : 1}
            heard={kind === "kayit" && o.recording?.scale === null}
            playing={playing && !au.loading}
          />
          {kind === "kayit" && o.recording && (
            <p className="text-[12px] leading-snug text-soft">
              {o.recording.measured ? <>Bu kayıtta ölçtüğümüz baskın frekans: <b className="text-ink">{fmt(o.recording.measured)}</b>. </> : null}
              Kayıt: <a className="link" href={o.recording.page} target="_blank" rel="noreferrer">{o.recording.credit} · {o.recording.license}</a>
            </p>
          )}
        </section>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-8">
        <section aria-label={FREKANS_ETIKETI}>
          <p className="flex flex-wrap items-baseline gap-x-2 font-bold leading-none tabular-nums" style={{ fontStretch: stretch(o.peak), color: z.color }}>
            {o.band ? (
              <span className="text-[44px] @3xl:text-[54px]">{fmtRange(o)}</span>
            ) : (
              <><span className="text-[72px] tracking-[-0.02em] @3xl:text-[92px]">{num}</span><span className="text-[28px]">{unit}</span></>
            )}
          </p>
          <p className="mt-2 text-[14px] font-semibold">{SIGNALS[o.signal]}. <span className="font-normal">{z.label}: {z.hint.toLocaleLowerCase("tr")}.</span></p>
          {o.basis && <p className="mt-1 max-w-[60ch] text-[13px] text-soft">{o.basis}</p>}
          <div className="mt-4"><RangeBar min={o.min} max={o.max} color={z.color} /></div>
          <p className="mt-2 text-[13px] text-soft">Aralığı <b className="font-semibold text-ink">{fmtRange(o)}</b>. Açık yeşil bölüm insan kulağının aralığı.</p>
          <button type="button" aria-label={canliHaritaEtiketi(o.name)} onClick={() => os.haritadaGoster(o.slug)} className="btn btn-line mt-3">{HARITADA_GOSTER_METNI}</button>
        </section>

        <section>
          <h3 className="text-[19px] font-bold">İnsana faydası</h3>
          <div className="mt-2 rounded-lg bg-wash p-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Evidence level={o.humanLevel} />
              {o.humanPath !== "yok" && <span className="text-[13px]">Etki yolu: {o.humanPath}</span>}
              <button type="button" onClick={() => os.open("yontem")} className="link text-[13px]">Düzeyler ne demek?</button>
            </div>
            <p className="mt-3 text-[16px] font-semibold leading-snug">{o.humanTitle}</p>
            <p className="mt-1.5 max-w-[62ch]">{o.humanText}</p>
          </div>
        </section>

        <section>
          <h3 className="text-[19px] font-bold">Hangi canlıları etkiliyor</h3>
          {o.affected.length ? (
            <ul className="mt-1 divide-y divide-line">
              {o.affected.map((a) => (
                <li key={a.who + a.text} className="py-3">
                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b className="font-semibold">{a.who}</b><span className={`rounded px-1.5 py-0.5 text-[12px] font-semibold ${EFFECT[a.effect].cls}`}>{EFFECT[a.effect].label}</span></p>
                  <p className="mt-0.5 max-w-[62ch] text-soft">{a.text}</p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-soft">Bu sesin başka canlılara etkisi arşivde gösterilmedi.</p>}
        </section>

        <YakinCanlilar peak={o.peak} haricSlug={o.slug} />

        <section className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <div><h3 className="text-[19px] font-bold">Nasıl oluşuyor</h3><p className="mt-1 max-w-[62ch]">{o.origin}</p></div>
          <div><h3 className="text-[19px] font-bold">Ne işe yarıyor</h3><p className="mt-1 max-w-[62ch]">{o.purpose}</p></div>
          {o.latin && !o.own && (
            <button type="button" className="btn btn-line justify-self-start" onClick={() => os.show({ kind: "dunya", latin: o.latin, label: o.name })}>Sınıflandırma ve dünyadan kayıtlar</button>
          )}
        </section>

        <Literature latin={o.latin} sources={o.sources} />
        <Notes refKey={`o:${o.slug}`} label={o.name} />

        {o.own && (
          <section className="border-t border-line pt-4 text-[14px]">
            {ask ? (
              <div className="flex flex-wrap items-center gap-2"><p className="mr-2">{o.name} ve notları silinsin mi?</p><button type="button" className="btn bg-needle!" onClick={() => os.removeOrganism(o)}>Sil</button><button type="button" className="btn btn-line" onClick={() => setAsk(false)}>Vazgeç</button></div>
            ) : <button type="button" className="link" onClick={() => setAsk(true)}>Eklediğim bu canlıyı sil</button>}
          </section>
        )}
      </div>
    </article>
  );
}
