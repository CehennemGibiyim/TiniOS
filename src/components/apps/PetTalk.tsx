"use client";
import { useEffect, useRef, useState } from "react";
import { playBuffer, stop, useAudio } from "@/lib/audio";
import {
  cerceveleriOzetle, ceviriOrani, sesiYorumla, taklitPuani, HEDEFLER, cagriSentezi,
  type Cerceve, type Hedef, type Ozet, type Yorum,
} from "@/lib/hayvan-dili";
import { fmt } from "@/lib/freq";
import { renderSynth } from "@/lib/synth";
import { Icon, Loading, Seg } from "../bits";
import { useOs } from "../os/context";
import { BASKIN_PERDE_PARENTEZ_ETIKETI, DARBE_ETIKETI, DOGRU_UNLEM_METNI, EGITSEL_CIKARIMLAR_METNI, HAYVAN_DILI_ACIKLAMA_ILK, HAYVAN_DILI_ACIKLAMA_ORTA, HAYVAN_DILI_ACIKLAMA_SON, HAYVANLAR_KELIMELER_METNI, HAYVAN_DILI_BASLIGI, HAYVAN_DINLENIYOR_METNI, KALIP_UYGUNLUGU_ETIKETI, PERDE_YONU_ETIKETI, SES_YOK_METNI, SESLI_ORAN_ETIKETI, SN_ETIKETI, SU_AN_ETIKETI, SURE_ETIKETI, yanitMetni, HANGI_HAYVANA_SESLENIYORSUNUZ_METNI, NE_SOYLEMEK_ISTIYORSUNUZ_METNI, KAYDI_BITIR_METNI, KONUSMANIZI_KAYDEDIN_METNI, DINLENIYOR_PERDE_ETIKETI, KAYDIN_ORTANCA_PERDESI_ETIKETI, BANDINA_ORANI_METNI, NOTUNUZ_ETIKETI, NIYET_NOTU_DEVAMI, DINLEMEYI_BITIR_METNI, HAYVANI_DINLE_METNI, DOSYA_OLCMEK_ISTASYON_METNI, OLCUM_BASKIN_PERDE_ETIKETI, IPUCU_ETIKETI, PUANINIZ_ETIKETI, DOGRU_METNI, ILK_SORUYU_BASLAT_METNI, SESI_YENIDEN_DINLE_METNI, YENI_SORU_METNI, SIRA_SENDE_ETIKETI, TAKLIT_CUMLESI, TAKLIDIMI_OLC_METNI, SIZIN_ORTANCA_PERDENIZ_ETIKETI, HEDEF_ETIKETI, PERDE_NEREDEYSE_AYNI_METNI, PERDE_YAKIN_METNI, PERDE_UZAK_METNI, HEDEF_HAYVAN_ETIKETI, NIYET_YER_TUTUCU, taklitPuanEtiketi } from "@/lib/mode";

type Mod = "cevir" | "dinle" | "alistirma";
const PUAN_KEY = "tinios-dil-puan";

/** Mikrofondan perde + düzey çerçeveleri yakalar (Dinleme İstasyonu'ndaki canlı çözümlemenin kayıtlı hâli). */
async function yakala(
  durdur: { v: boolean },
  sureSn: number,
  onFrame: (hz: number | null, rms: number) => void,
): Promise<Cerceve[]> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const ctx = new AudioContext();
  const frames: Cerceve[] = [];
  try {
    const an = ctx.createAnalyser();
    an.fftSize = 8192;
    an.smoothingTimeConstant = 0.4;
    ctx.createMediaStreamSource(stream).connect(an);
    const db = new Float32Array(an.frequencyBinCount);
    const td = new Float32Array(an.fftSize);
    const hzPerBin = ctx.sampleRate / an.fftSize;
    const t0 = performance.now();
    let lastPush = 0;
    await new Promise<void>((resolve) => {
      const tick = () => {
        const el = (performance.now() - t0) / 1000;
        an.getFloatFrequencyData(db);
        an.getFloatTimeDomainData(td);
        let rms = 0;
        for (let i = 0; i < td.length; i++) rms += td[i] * td[i];
        rms = Math.sqrt(rms / td.length);
        let hz: number | null = null;
        const k0 = Math.max(2, Math.ceil(18 / hzPerBin));
        let pk = k0;
        let total = 0;
        for (let k = k0; k < db.length - 1; k++) {
          if (db[k] > db[pk]) pk = k;
          total += Math.max(-120, db[k]);
        }
        const floor = total / Math.max(1, db.length - 1 - k0);
        if (db[pk] > -78 && db[pk] - floor > 20) {
          const [l, m, r] = [db[pk - 1], db[pk], db[pk + 1]];
          hz = (pk + Math.max(-0.5, Math.min(0.5, (l - r) / (2 * (l - 2 * m + r)) || 0))) * hzPerBin;
        }
        if (el - lastPush >= 0.09) {
          lastPush = el;
          frames.push({ t: +el.toFixed(3), hz, rms });
          onFrame(hz, rms);
        }
        if (durdur.v || el >= sureSn) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  } finally {
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close();
  }
  return frames;
}

/** Kaydedilen perde konturunu hedef hayvanın bandına taşıyıp yeni tampon üretir. */
async function cevrilmisTampon(frames: Cerceve[], oran: number, hedef: Hedef): Promise<AudioBuffer> {
  const sure = Math.min(8, Math.max(1, (frames[frames.length - 1]?.t ?? 1) + 0.3));
  const off = new OfflineAudioContext(1, 44100, Math.ceil(sure * 44100));
  const master = off.createGain();
  master.gain.value = 0;
  const lp = off.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = Math.min(4000, hedef.max * 2.2);
  lp.connect(master).connect(off.destination);
  const g1 = off.createGain(); g1.gain.value = 0.55; g1.connect(lp);
  const g2 = off.createGain(); g2.gain.value = 0.35; g2.connect(lp);
  const o1 = off.createOscillator(); o1.type = "sawtooth"; o1.connect(g1);
  const o2 = off.createOscillator(); o2.type = "sine"; o2.connect(g2);
  let onceki = hedef.peak;
  frames.forEach((f, i) => {
    const t = f.t;
    if (f.hz) onceki = Math.max(hedef.min * 0.7, Math.min(hedef.max * 1.4, f.hz * oran));
    o1.frequency.setTargetAtTime(onceki, t, 0.03);
    o2.frequency.setTargetAtTime(onceki, t, 0.03);
    const gen = f.hz ? Math.max(0.06, Math.min(0.85, f.rms * 4)) : 0;
    master.gain.setTargetAtTime(i === 0 ? gen : gen, t, 0.04);
  });
  master.gain.setTargetAtTime(0, Math.max(0, sure - 0.15), 0.05);
  o1.start(0); o2.start(0);
  o1.stop(sure); o2.stop(sure);
  return off.startRendering();
}

const rastgeleHedef = (hariç?: string): Hedef => {
  const havuz = HEDEFLER.filter((h) => h.id !== hariç);
  return havuz[Math.floor(Math.random() * havuz.length)];
};

export function PetTalk() {
  const os = useOs();
  const au = useAudio();
  const [mod, setMod] = useState<Mod>("cevir");
  const [hedefId, setHedefId] = useState("kedi");
  const hedef = HEDEFLER.find((h) => h.id === hedefId) ?? HEDEFLER[0];
  const [niyet, setNiyet] = useState("");
  const [frames, setFrames] = useState<Cerceve[]>([]);
  const [kayit, setKayit] = useState<"bos" | "kaydediliyor" | "hazir" | "hata">("bos");
  const [canli, setCanli] = useState<{ hz: number | null; rms: number }>({ hz: null, rms: 0 });
  const [ozet, setOzet] = useState<Ozet | null>(null);
  const [yorumlar, setYorumlar] = useState<Yorum[]>([]);
  const [hata, setHata] = useState<string | null>(null);
  const durdurRef = useRef({ v: false });

  // Alıştırma durumu
  const [soru, setSoru] = useState<Hedef | null>(null);
  const [secenekler, setSecenekler] = useState<Hedef[]>([]);
  const [secim, setSecim] = useState<string | null>(null);
  const [echoHz, setEchoHz] = useState<number | null>(null);
  const [puan, setPuan] = useState<{ d: number; t: number }>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(PUAN_KEY) ?? "") as { d?: number; t?: number };
      return { d: v.d ?? 0, t: v.t ?? 0 };
    } catch {
      return { d: 0, t: 0 };
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(PUAN_KEY, JSON.stringify(puan));
    } catch {}
  }, [puan]);

  const kaydet = async (sureSn: number, sonra: (f: Cerceve[]) => void) => {
    if (kayit === "kaydediliyor") return;
    setHata(null);
    setKayit("kaydediliyor");
    durdurRef.current.v = false;
    try {
      const f = await yakala(durdurRef.current, sureSn, (hz, rms) => setCanli({ hz, rms }));
      setFrames(f);
      setKayit("hazir");
      sonra(f);
    } catch {
      setKayit("hata");
      setHata("Mikrofon açılamadı. Tarayıcının mikrofon iznini verin (üstteki kilit simgesi) ve yeniden deneyin.");
    }
  };

  const hazirCal = (h: Hedef) => {
    const pcm = renderSynth(cagriSentezi(h.id));
    void playBuffer(`dil:hazir:${h.id}`, `${h.hayvan} · ${h.cagri} (model)`, h.peak, async () => {
      const b = new OfflineAudioContext(1, 1, 44100).createBuffer(1, pcm.length, 44100);
      b.copyToChannel(pcm, 0);
      return b;
    });
  };

  const cevirCal = async () => {
    if (!frames.length) return;
    const o = cerceveleriOzetle(frames);
    const oran = ceviriOrani(o.baskinHz, hedef);
    const tampon = await cevrilmisTampon(frames, oran, hedef);
    void playBuffer("dil:ceviri", `${hedef.hayvan} perdesinde sesiniz`, hedef.peak, async () => tampon);
  };

  const dinleSonuc = (f: Cerceve[]) => {
    const o = cerceveleriOzetle(f);
    setOzet(o);
    setYorumlar(sesiYorumla(o));
  };

  const yeniSoru = () => {
    const s = rastgeleHedef(soru?.id);
    const sec = [s, ...HEDEFLER.filter((h) => h.id !== s.id).sort(() => Math.random() - 0.5).slice(0, 2)];
    setSoru(s);
    setSecenekler(sec.sort(() => Math.random() - 0.5));
    setSecim(null);
    setEchoHz(null);
    hazirCal(s);
  };

  const secCevap = (h: Hedef) => {
    if (!soru || secim) return;
    setSecim(h.id);
    setPuan((p) => ({ t: p.t + 1, d: p.d + (h.id === soru.id ? 1 : 0) }));
  };

  const ozetF = frames.length ? cerceveleriOzetle(frames) : null;
  const arsivHayvan = os.organisms.find((o) => o.slug === hedef.slug);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5 p-4 @3xl:p-6">
      <header>
        <h2 className="text-[28px] font-bold leading-tight" style={{ fontStretch: "115%" }}>{HAYVAN_DILI_BASLIGI}</h2>
        <p className="mt-1 max-w-[68ch] text-[14px]">
          {HAYVAN_DILI_ACIKLAMA_ILK}
          {HAYVAN_DILI_ACIKLAMA_ORTA} <b>{EGITSEL_CIKARIMLAR_METNI}</b>{HAYVAN_DILI_ACIKLAMA_SON}
          {HAYVANLAR_KELIMELER_METNI}
        </p>
      </header>

      <Seg label="Bölüm" value={mod} onChange={(m) => { setMod(m); stop(); }} options={[
        { id: "cevir", label: "Konuşmamı Çevir" },
        { id: "dinle", label: "Dinle ve Anla" },
        { id: "alistirma", label: "Dil Alıştırma" },
      ]} />

      {hata && <p role="alert" className="rounded-md bg-[#fbdcd3] px-3 py-2 text-[13px]">{hata}</p>}

      {mod === "cevir" && (
        <div className="grid gap-4">
          <div className="grid gap-3 @md:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[13px] font-semibold">{HANGI_HAYVANA_SESLENIYORSUNUZ_METNI}</span>
              <select className="field" value={hedefId} onChange={(e) => setHedefId(e.target.value)} aria-label={HEDEF_HAYVAN_ETIKETI}>
                {HEDEFLER.map((h) => <option key={h.id} value={h.id}>{h.hayvan} — {h.cagri} (~{fmt(h.peak)})</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[13px] font-semibold">{NE_SOYLEMEK_ISTIYORSUNUZ_METNI}</span>
              <input className="field" value={niyet} onChange={(e) => setNiyet(e.target.value)} placeholder={NIYET_YER_TUTUCU} />
            </label>
          </div>
          <p className="max-w-[68ch] text-[13px] text-soft">{hedef.aciklama}</p>

          <div className="flex flex-wrap items-center gap-3">
            {kayit === "kaydediliyor" ? (
              <button type="button" className="btn bg-needle!" onClick={() => { durdurRef.current.v = true; }}>
                <Icon name="stop" size={14} fill /> {KAYDI_BITIR_METNI}
              </button>
            ) : (
              <button type="button" className="btn bg-needle!" onClick={() => void kaydet(5, () => {})}>
                <Icon name="play" size={14} fill /> {KONUSMANIZI_KAYDEDIN_METNI}
              </button>
            )}
            <span className="text-[13px] text-soft" aria-live="polite">
              {kayit === "kaydediliyor" ? <>{DINLENIYOR_PERDE_ETIKETI} <b className="text-ink tabular-nums">{canli.hz ? fmt(canli.hz) : "—"}</b></>
                : ozetF?.baskinHz ? <>{KAYDIN_ORTANCA_PERDESI_ETIKETI} <b className="text-ink tabular-nums">{fmt(ozetF.baskinHz)}</b> · {hedef.hayvan} {BANDINA_ORANI_METNI}{ceviriOrani(ozetF.baskinHz, hedef).toFixed(2)}</>
                : "Kaydetmek için mikrofon izni istenir; sesiniz cihazınızda kalır, hiçbir yere gönderilmez."}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-line" disabled={!frames.length || kayit === "kaydediliyor"} onClick={() => void cevirCal()}>
              <Icon name="vol" size={15} /> Dinlet: {hedef.hayvan.toLocaleLowerCase("tr")} perdesinde sesiniz
            </button>
            <button type="button" className="btn btn-line" onClick={() => hazirCal(hedef)}>
              <Icon name="play" size={14} fill /> Hazır {hedef.cagri.toLocaleLowerCase("tr")} dinle
            </button>
            {au.key?.startsWith("dil:") && (
              <button type="button" className="btn btn-line" onClick={() => stop()}><Icon name="stop" size={14} /> Durdur</button>
            )}
            {arsivHayvan && (
              <button type="button" className="btn btn-line" onClick={() => os.show({ kind: "arsiv", slug: arsivHayvan.slug })}>
                {arsivHayvan.name} arşiv dosyasını aç
              </button>
            )}
          </div>
          {niyet && frames.length > 0 && <p className="text-[13px]"><b>{NOTUNUZ_ETIKETI}</b> “{niyet}”{NIYET_NOTU_DEVAMI}</p>}
          {kayit === "kaydediliyor" && <Loading text="Sesiniz kaydediliyor…" />}
        </div>
      )}

      {mod === "dinle" && (
        <div className="grid gap-4">
          <p className="max-w-[68ch] text-[14px]">
            Hayvanınızın sesini mikrofona doğrultun ve <b>5 saniye dinleyin</b>. Uygulama perdeyi, süreyi ve darbeleri ölçüp kalıbı yorumlar:
            mırlama, havlama, miyav, hırlama, ötüş… Yorumlar olasılıksaldır; bakımı, beden dilini ve bağlamı da gözetin.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {kayit === "kaydediliyor" ? (
              <button type="button" className="btn bg-needle!" onClick={() => { durdurRef.current.v = true; }}>
                <Icon name="stop" size={14} fill /> {DINLEMEYI_BITIR_METNI}
              </button>
            ) : (
              <button type="button" className="btn bg-needle!" onClick={() => { setOzet(null); setYorumlar([]); void kaydet(5, dinleSonuc); }}>
                <Icon name="play" size={14} fill /> {HAYVANI_DINLE_METNI}
              </button>
            )}
            <button type="button" className="btn btn-line" onClick={() => os.open("istasyon")}>{DOSYA_OLCMEK_ISTASYON_METNI}</button>
            <span className="text-[13px] text-soft tabular-nums" aria-live="polite">
              {kayit === "kaydediliyor" ? <>{SU_AN_ETIKETI} {canli.hz ? fmt(canli.hz) : SES_YOK_METNI}</> : null}
            </span>
          </div>
          {kayit === "kaydediliyor" && <Loading text={HAYVAN_DINLENIYOR_METNI} />}
          {ozet && (
            <>
              <p className="text-[13px] text-soft">
                {OLCUM_BASKIN_PERDE_ETIKETI} <b className="text-ink">{ozet.baskinHz ? fmt(ozet.baskinHz) : "—"}</b> {SURE_ETIKETI} {ozet.sureSn.toFixed(1)} {SN_ETIKETI} {DARBE_ETIKETI} {ozet.darbeSayisi} {PERDE_YONU_ETIKETI} {ozet.yon} {SESLI_ORAN_ETIKETI}{Math.round(ozet.aktifOran * 100)}
              </p>
              <ul className="grid gap-2">
                {yorumlar.map((y) => (
                  <li key={y.etiket} className="rounded-xl bg-wash p-3">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <b>{y.etiket}</b>
                      <span className="text-[12px] font-semibold text-soft">{KALIP_UYGUNLUGU_ETIKETI}{y.olasilik}</span>
                    </p>
                    <p className="mt-1 max-w-[68ch] text-[13px]">{y.aciklama}</p>
                    <p className="mt-1 text-[12px] text-soft"><b>{IPUCU_ETIKETI}</b> {y.ipucu}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {mod === "alistirma" && (
        <div className="grid gap-4">
          <p className="text-[13px] text-soft">{PUANINIZ_ETIKETI} <b className="text-ink">{puan.d}/{puan.t}</b> {DOGRU_METNI}{puan.t ? ` (%${Math.round((puan.d / puan.t) * 100)})` : ""}</p>
          {!soru ? (
            <div>
              <p className="max-w-[68ch] text-[14px]">Uygulama bir hayvan sesi çalar; hangi hayvan olduğunu tahmin edin. Sonra aynı sesi kendi sesinizle taklit edip perdenizi ölçtürün.</p>
              <button type="button" className="btn bg-needle! mt-3" onClick={yeniSoru}><Icon name="play" size={14} fill /> {ILK_SORUYU_BASLAT_METNI}</button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-line" onClick={() => hazirCal(soru)}><Icon name="play" size={14} fill /> {SESI_YENIDEN_DINLE_METNI}</button>
                <button type="button" className="btn btn-line" onClick={yeniSoru}>{YENI_SORU_METNI}</button>
              </div>
              <ul className="grid gap-2 @md:grid-cols-3">
                {secenekler.map((h) => {
                  const dogru = secim !== null && h.id === soru.id;
                  const yanlisSecili = secim === h.id && h.id !== soru.id;
                  return (
                    <li key={h.id}>
                      <button type="button" disabled={secim !== null} onClick={() => secCevap(h)}
                        className={`w-full rounded-xl border p-3 text-left ${dogru ? "border-[#2c7a4b] bg-[#e2f2e6] text-[#14532d]" : yanlisSecili ? "border-[#b92f0f] bg-[#fbdcd3] text-[#7a1f08]" : "border-line hover:bg-wash"}`}>
                        <b>{h.hayvan}</b> <span className="text-soft">· {h.cagri}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {secim && (
                <div className="rounded-xl bg-wash p-3">
                  <p className="font-semibold">{secim === soru.id ? DOGRU_UNLEM_METNI : yanitMetni(soru.hayvan)} <span className="font-normal text-soft">{BASKIN_PERDE_PARENTEZ_ETIKETI}{fmt(soru.peak)})</span></p>
                  <p className="mt-1 max-w-[68ch] text-[13px]">{soru.aciklama}</p>
                </div>
              )}
              <div className="grid gap-2">
                <p className="text-[14px]"><b>{SIRA_SENDE_ETIKETI}</b> {soru.hayvan.toLocaleLowerCase("tr")}{TAKLIT_CUMLESI}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" className="btn btn-line" disabled={kayit === "kaydediliyor"} onClick={() => void kaydet(3, (f) => { setEchoHz(cerceveleriOzetle(f).baskinHz); })}>
                    <Icon name="play" size={14} fill /> {TAKLIDIMI_OLC_METNI}
                  </button>
                  {kayit === "kaydediliyor" && <span className="text-[13px] text-soft tabular-nums">{SU_AN_ETIKETI} {canli.hz ? fmt(canli.hz) : SES_YOK_METNI}</span>}
                </div>
                {echoHz !== null && (
                  <p className="text-[14px]">
                    {SIZIN_ORTANCA_PERDENIZ_ETIKETI} <b className="tabular-nums">{fmt(echoHz)}</b>{HEDEF_ETIKETI} <b className="tabular-nums">{fmt(soru.peak)}</b> ·{" "}
                    <b>{taklitPuanEtiketi(taklitPuani(soru.peak, echoHz))}</b>
                    {taklitPuani(soru.peak, echoHz) >= 80 ? PERDE_NEREDEYSE_AYNI_METNI : taklitPuani(soru.peak, echoHz) >= 55 ? PERDE_YAKIN_METNI : PERDE_UZAK_METNI}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
