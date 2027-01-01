"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { measure, type Measure } from "@/lib/analyse";
import { spektrumNoktalari } from "@/lib/cizim";
import { olayKaydet } from "@/lib/olay";
import { ISTASYON_BASLIGI, SPEKTRUMU_INDIR_METNI, DUVAR_KAGIDI_YAP_METNI, SES_DOSYASI_SECIN_METNI, DOSYADA_SES_YOK_METNI, CANLI_OLARAK_EKLE_METNI, OLCUM_AKTARILDI_METNI, AYNI_FREKANS_BASLIGI, AYNI_FREKANS_NOTU, KAYDEDILMIS_OLCUM_BASLIGI, OLCUM_SECIN_SECENEGI, KIRMIZI_BU_OLCUM_ETIKETI, KESIKLI_GRI_ETIKETI, CANLI_SPEKTROGRAM_ETIKETI, KARSILASTIRILACAK_OLCUM_ETIKETI, OLCUM_ADI_ETIKETI, OLCUM_ADI_YER_TUTUCU, OLCUMU_KAYDET_METNI, ozelDuvarYaz, SPEKTRUM_SEKLI_KARSILASTIRMASI_ETIKETI, taslakCanliYaz } from "@/lib/mode";
import { decode, playBuffer, stop, useAudio } from "@/lib/audio";
import { fmt, hzParts, stretch, ZONES, zoneOf } from "@/lib/freq";
import { Icon, Loading, Seg } from "../bits";
import { Spectrogram } from "../viz/Spectrogram";
import { useOs } from "../os/context";
import { Near } from "./Near";

const LO = 40;
type Mic = { ctx: AudioContext; stream: MediaStream; raf: number };

export function Station() {
  const os = useOs();
  const au = useAudio();
  const [mode, setMode] = useState<"mikrofon" | "dosya">("mikrofon");
  const [mic, setMic] = useState<"kapali" | "aciliyor" | "acik" | "hata">("kapali");
  const [live, setLive] = useState<{ now: number | null; stable: Measure | null; sr: number }>({ now: null, stable: null, sr: 48000 });
  const [file, setFile] = useState<{ name: string; buffer?: AudioBuffer; result?: Measure | null; error?: string; busy?: boolean; n: number } | null>(null);
  const [label, setLabel] = useState("");
  const [karsId, setKarsId] = useState("");
  const rig = useRef<Mic | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const shut = useCallback(() => {
    const r = rig.current;
    if (!r) return;
    cancelAnimationFrame(r.raf);
    r.stream.getTracks().forEach((t) => t.stop());
    void r.ctx.close();
    rig.current = null;
  }, []);
  useEffect(() => shut, [shut]);

  const start = async () => {
    setMic("aciliyor");
    stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 8192;
      an.smoothingTimeConstant = 0.4;
      ctx.createMediaStreamSource(stream).connect(an);
      const db = new Float32Array(an.frequencyBinCount);
      const hz = ctx.sampleRate / an.fftSize;
      const top = ctx.sampleRate / 2;
      const history: { t: number; f: number; row: Float32Array }[] = [];
      let last = 0;
      const tick = (t: number) => {
        an.getFloatFrequencyData(db);
        const k0 = Math.ceil(LO / hz);
        let pk = k0;
        let total = 0;
        for (let k = k0; k < db.length - 1; k++) {
          if (db[k] > db[pk]) pk = k;
          total += Math.max(-120, db[k]);
        }
        const floor = total / (db.length - 1 - k0);
        let now: number | null = null;
        if (db[pk] > -75 && db[pk] - floor > 22) {
          const [l, m, r] = [db[pk - 1], db[pk], db[pk + 1]];
          now = (pk + Math.max(-0.5, Math.min(0.5, (l - r) / (2 * (l - 2 * m + r)) || 0))) * hz;
          const row = new Float32Array(96);
          for (let i = 0; i < 96; i++) {
            const a = Math.floor((LO * (top / LO) ** (i / 96)) / hz);
            const z = Math.ceil((LO * (top / LO) ** ((i + 1) / 96)) / hz);
            let v = -120;
            for (let k = a; k < z && k < db.length; k++) v = Math.max(v, db[k]);
            row[i] = Math.max(0, Math.min(1, (v - db[pk] + 50) / 50));
          }
          history.push({ t, f: now, row });
        }
        while (history.length && t - history[0].t > 3000) history.shift();
        const cv = canvas.current;
        if (cv) {
          const c = cv.getContext("2d")!;
          c.drawImage(cv, -2, 0);
          c.fillStyle = "#10231a";
          c.fillRect(cv.width - 2, 0, 2, cv.height);
          for (let y = 0; y < cv.height; y++) {
            const k = Math.floor((LO * (top / LO) ** (1 - y / cv.height)) / hz);
            const v = Math.max(0, (db[k] + 95) / 60);
            if (v > 0.05) {
              c.fillStyle = `rgba(134,220,176,${Math.min(1, v * v)})`;
              c.fillRect(cv.width - 2, y, 2, 1);
            }
          }
        }
        if (t - last > 150) {
          last = t;
          let stable: Measure | null = null;
          if (history.length > 8) {
            const f = history.map((h) => h.f).sort((a, b) => a - b);
            const spectrum = Array.from({ length: 96 }, (_, i) => +(history.reduce((s, h) => s + h.row[i], 0) / history.length).toFixed(3));
            stable = { peak: f[Math.floor(f.length / 2)], low: f[Math.floor(f.length * 0.05)], high: f[Math.floor(f.length * 0.95)], spectrum, sure: true };
          }
          setLive((p) => ({ now, stable: stable ?? p.stable, sr: ctx.sampleRate }));
        }
        if (rig.current) rig.current.raf = requestAnimationFrame(tick);
      };
      rig.current = { ctx, stream, raf: 0 };
      rig.current.raf = requestAnimationFrame(tick);
      setMic("acik");
    } catch {
      setMic("hata");
    }
  };

  const analyseFile = async (f: File) => {
    const n = (file?.n ?? 0) + 1;
    stop();
    setFile({ name: f.name, busy: true, n });
    try {
      if (f.size > 40_000_000) throw new Error("Dosya 40 MB’tan büyük. Daha kısa bir bölüm seçin.");
      const buffer = await decode(await f.arrayBuffer()).catch(() => {
        throw new Error("Bu dosya açılamadı. WAV, MP3, M4A ya da OGG deneyin.");
      });
      await new Promise((r) => setTimeout(r, 30));
      setFile({ name: f.name, buffer, result: measure(buffer, 40, "none"), n });
    } catch (e) {
      setFile({ name: f.name, error: (e as Error).message, n });
    }
  };

  const result = mode === "mikrofon" ? live.stable : (file?.result ?? null);
  const shown = mode === "mikrofon" ? (mic === "acik" ? (live.now ?? live.stable?.peak) : live.stable?.peak) : file?.result?.peak;
  const save = async () => {
    if (!result) return;
    const name = label.trim() || (mode === "dosya" ? file!.name : "Mikrofon ölçümü");
    try {
      await os.saveMeasurement({ ref: null, label: name, peak: result.peak, low: result.low, high: result.high, source: mode, spectrum: result.spectrum });
      setLabel("");
    } catch (e) {
      os.say((e as Error).message);
    }
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5 p-4 @3xl:p-6">
      <header>
        <h2 className="text-[26px] font-bold leading-tight">{ISTASYON_BASLIGI}</h2>
        <p className="mt-1 max-w-[65ch] text-[14px]">Yanınızdaki canlıyı mikrofonla dinleyin ya da bir ses dosyası açın; frekansını ölçüp defterinize kaydedin.</p>
      </header>
      <Seg label="Kaynak" value={mode} onChange={(m) => { setMode(m); if (m === "dosya") { shut(); setMic("kapali"); } }} options={[{ id: "mikrofon", label: "Mikrofon" }, { id: "dosya", label: "Ses dosyası" }]} />

      {mode === "mikrofon" ? (
        <section className="grid gap-3">
          <div className="relative overflow-hidden rounded-lg bg-ink">
            <canvas ref={canvas} width={720} height={220} className="block h-56 w-full" aria-label={CANLI_SPEKTROGRAM_ETIKETI} role="img" />
            <span className="absolute left-2 top-1.5 text-[11px] text-white/80">{fmt(Math.round(live.sr / 2))}</span>
            <span className="absolute bottom-1.5 left-2 text-[11px] text-white/80">{fmt(LO)}</span>
            {mic !== "acik" && <p className="absolute inset-0 grid place-items-center px-6 text-center text-[14px] text-white">{mic === "aciliyor" ? "Mikrofon izni bekleniyor…" : "Dinlemeyi başlatınca ses burada akar."}</p>}
          </div>
          <button type="button" className="btn justify-self-start" disabled={mic === "aciliyor"} onClick={() => { if (mic === "acik") { shut(); setMic("kapali"); } else void start(); }}>
            <Icon name={mic === "acik" ? "stop" : "play"} size={15} fill /> {mic === "acik" ? "Dinlemeyi durdur" : "Mikrofonla dinle"}
          </button>
          <button type="button" className="btn btn-line" disabled={mic !== "acik"} onClick={() => {
            canvas.current?.toBlob((b) => {
              if (!b) return;
              const url = URL.createObjectURL(b);
              const a = document.createElement("a");
              a.href = url;
              a.download = `tinios-spektrum-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.png`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 4000);
            }, "image/png");
          }}>{SPEKTRUMU_INDIR_METNI}</button>
          <button type="button" className="btn btn-line" disabled={mic !== "acik"} onClick={() => {
            const c = canvas.current;
            if (!c) return;
            c.toBlob((b) => {
              if (!b) return;
              const url = URL.createObjectURL(b);
              const img = new Image();
              img.onload = () => {
                const k = Math.min(1, 1280 / img.width);
                const duv = document.createElement("canvas");
                duv.width = Math.round(img.width * k);
                duv.height = Math.round(img.height * k);
                const cx2 = duv.getContext("2d")!;
                cx2.fillStyle = "#0b1a12";
                cx2.fillRect(0, 0, duv.width, duv.height);
                cx2.drawImage(img, 0, 0, duv.width, duv.height);
                URL.revokeObjectURL(url);
                if (ozelDuvarYaz(duv.toDataURL("image/jpeg", 0.85))) {
                  os.setSettings({ wallpaper: "ozel" });
                  os.say("Duvar kağıdınız bu spektrum oldu.");
                } else os.say("Duvar kağıdı kaydedilemedi; tarayıcı deposu dolu olabilir.");
              };
              img.src = url;
            }, "image/png");
          }}>{DUVAR_KAGIDI_YAP_METNI}</button>
          {mic === "hata" && <p role="alert" className="rounded-md bg-[#fbdcd3] px-3 py-2 text-[14px]">Mikrofona erişilemedi. Tarayıcıda izin verin; önizleme penceresi izin vermiyorsa uygulamayı yeni sekmede açın ya da “Ses dosyası”nı kullanın.</p>}
          <p className="text-[12px] text-soft">Ses cihazınızdan çıkmaz; yalnızca kaydettiğiniz ölçüm saklanır (statik sürümde bu cihazda). Sıradan mikrofonlar yaklaşık {fmt(Math.round(live.sr / 2))} üstünü duyamaz: yarasa ve bitki ultrasesi için özel mikrofon gerekir.</p>
        </section>
      ) : (
        <section className="grid gap-3">
          <label className="grid gap-1">
            <span className="text-[14px] font-semibold">{SES_DOSYASI_SECIN_METNI}</span>
            <input className="field" type="file" accept="audio/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) void analyseFile(f); }} />
            <span className="text-[12px] text-soft">Dosya yüklenmez, tarayıcınızda çözümlenir. Ultrases kayıtları tarayıcı tarafından 44,1 kHz’e indirildiği için 22 kHz üstü görünmez.</span>
          </label>
          {file?.busy && <Loading text="Çözümleniyor…" />}
          {file?.error && <p role="alert" className="text-[14px] text-needle">{file.error}</p>}
          {file?.buffer && (
            <>
              <button type="button" className="btn btn-line justify-self-start" onClick={() => (au.key === `dosya:${file.n}` ? stop() : void playBuffer(`dosya:${file.n}`, file.name, file.result?.peak ?? null, async () => file.buffer!))}>
                <Icon name={au.key === `dosya:${file.n}` ? "stop" : "play"} size={15} fill /> {file.name}
              </button>
              <Spectrogram id={`dosya:${file.n}`} load={async () => file.buffer!} color="#10231a" playing={au.key === `dosya:${file.n}`} />
              {!file.result && <p className="text-[14px]">{DOSYADA_SES_YOK_METNI}</p>}
            </>
          )}
        </section>
      )}

      {shown ? (
        <section className="grid gap-4 rounded-xl bg-wash p-4">
          <div>
            <p className="text-[64px] font-bold leading-none tabular-nums" style={{ color: ZONES[zoneOf(shown)].color, fontStretch: stretch(shown) }}>{hzParts(shown)[0]} <span className="text-[0.4em]">{hzParts(shown)[1]}</span></p>
            {result && <p className="mt-1 text-[13px]">{mode === "mikrofon" ? "Son 3 saniyenin ortancası" : result.sure ? "Dosyada öne çıkan sesin baskın frekansı" : "Net ayrışan bir ses yok; en güçlü frekans"}: <b>{fmt(result.peak)}</b>. Aralık {fmt(result.low)} – {fmt(result.high)}.</p>}
          </div>
          {result && (
            <div className="flex flex-wrap gap-2">
              <input className="field min-w-0 flex-1 basis-48" value={label} maxLength={120} onChange={(e) => setLabel(e.target.value)} placeholder={OLCUM_ADI_YER_TUTUCU} aria-label={OLCUM_ADI_ETIKETI} />
              <button type="button" className="btn" onClick={() => void save()}>{OLCUMU_KAYDET_METNI}</button>
              <button type="button" className="btn btn-line" onClick={() => { taslakCanliYaz({ min: result.low, peak: result.peak, max: result.high, label }); os.open("ekle"); os.say(OLCUM_AKTARILDI_METNI); }}>{CANLI_OLARAK_EKLE_METNI}</button>
            </div>
          )}
          <div>
            <h3 className="mb-1 text-[15px] font-bold">{AYNI_FREKANS_BASLIGI}</h3>
            <p className="mb-2 text-[12px] text-soft">{AYNI_FREKANS_NOTU}</p>
            <Near hz={result?.peak ?? shown} />
          </div>
          {result && os.measurements.length > 0 && (
            <Karsilastirma
              suanki={result.spectrum}
              olcumler={os.measurements}
              secili={karsId}
              onSec={(id) => { setKarsId(id); if (id) olayKaydet("karsilastirma"); }}
            />
          )}
        </section>
      ) : null}
    </div>
  );
}

type OlcumMini = { id: number; label: string; peak: number; spectrum: number[] };

/** Bu ölçümün spektrum şeklini kaydedilmiş bir ölçümle üst üste gösterir. */
function Karsilastirma({ suanki, olcumler, secili, onSec }: { suanki: number[]; olcumler: OlcumMini[]; secili: string; onSec: (id: string) => void }) {
  const kayit = olcumler.find((m) => String(m.id) === secili);
  const cur = spektrumNoktalari(suanki, 560, 140);
  const eski = kayit ? spektrumNoktalari(kayit.spectrum, 560, 140) : null;
  return (
    <div>
      <h3 className="mb-1 text-[15px] font-bold">{KAYDEDILMIS_OLCUM_BASLIGI}</h3>
      <p className="mb-2 text-[12px] text-soft">İki eğri de kendi zirvesine ölçeklenir; şekillerin benzemesi aynı ses düzenine işaret eder. Noktalar zirve frekansını gösterir.</p>
      <select className="field" value={secili} onChange={(e) => onSec(e.target.value)} aria-label={KARSILASTIRILACAK_OLCUM_ETIKETI}>
        <option value="">{OLCUM_SECIN_SECENEGI}</option>
        {olcumler.map((m) => (
          <option key={m.id} value={m.id}>{m.label} — {fmt(m.peak)}</option>
        ))}
      </select>
      {kayit && eski && (
        <>
          <svg viewBox="0 0 560 140" className="mt-2 w-full rounded-lg bg-white/70 ring-1 ring-line" role="img" aria-label={SPEKTRUM_SEKLI_KARSILASTIRMASI_ETIKETI}>
            <polyline points={eski.noktalar} fill="none" stroke="#4a5f54" strokeWidth={2} strokeDasharray="5 3" />
            <polyline points={cur.noktalar} fill="none" stroke="#d93a16" strokeWidth={2} />
            <circle cx={eski.zirveX} cy={4} r={3.5} fill="#4a5f54" />
            <circle cx={cur.zirveX} cy={4} r={3.5} fill="#d93a16" />
          </svg>
          <p className="mt-1 text-[12px] text-soft">
            <span className="font-semibold text-[#d93a16]">{KIRMIZI_BU_OLCUM_ETIKETI}</span> {KESIKLI_GRI_ETIKETI} <b className="text-ink">{kayit.label}</b> ({fmt(kayit.peak)})
          </p>
        </>
      )}
    </div>
  );
}
