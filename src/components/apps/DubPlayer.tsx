"use client";
import { apiFetch } from "@/lib/localApi";
import { useEffect, useRef, useState } from "react";
import { ilerlemeKaydet, ilerlemeOku } from "@/lib/izleme";
import { speakTurkish, stopSpeech, useVoices } from "@/lib/narration";
import type { LibraryVideo } from "@/lib/types";
import { Icon, Loading } from "../bits";

type Cue = { start: number; end: number; text: string; tr: string };
type Dub = { videoUrl: string; sourceLang: string; sourceAuto: boolean; translator: string; translatorNow: string; cues: Cue[] };

/** Archive.org videosu: görüntü kendi videosundan, Türkçe ses ve altyazı çevrilmiş metinden. */
export function DubPlayer({ v }: { v: LibraryVideo }) {
  const [dub, setDub] = useState<Dub | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<Cue | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [on, setOn] = useState(true);
  const video = useRef<HTMLVideoElement>(null);
  const last = useRef(-1);
  const [devam, setDevam] = useState<number | null>(null);
  const sonKayit = useRef(0);
  const voice = useVoices();
  const hasTr = voice.hasTurkish;

  useEffect(() => {
    let dead = false;
    let timer = 0;
    const poll = async () => {
      try {
        const r = await apiFetch(`/api/video/tr?provider=${v.provider}&id=${encodeURIComponent(v.id)}`);
        const d = await r.json();
        if (dead) return;
        if (r.status === 202) timer = window.setTimeout(poll, 4000);
        else if (!r.ok) setError(d.error || "Türkçe sürüm hazırlanamadı.");
        else setDub(d as Dub);
      } catch (e) {
        if (!dead) setError((e as Error).message);
      }
    };
    void poll();
    return () => {
      clearTimeout(timer);
      dead = true;
      stopSpeech();
    };
  }, [v.provider, v.id]);

  // Kaldığın yerden devam: konum yüklenince geri sar, izledikçe ve kapanışta kaydet
  useEffect(() => {
    const el = video.current;
    if (!el || !dub) return;
    const kaydet = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) ilerlemeKaydet(v.provider, v.id, el.currentTime, el.duration);
    };
    const yukle = () => {
      const kayit = ilerlemeOku(v.provider, v.id);
      if (kayit && Number.isFinite(el.duration) && kayit.sn < el.duration * 0.95) {
        el.currentTime = kayit.sn;
        setDevam(kayit.sn);
        sonKayit.current = kayit.sn;
      }
    };
    const zaman = () => {
      if (Math.abs(el.currentTime - sonKayit.current) >= 5) {
        sonKayit.current = el.currentTime;
        kaydet();
      }
    };
    el.addEventListener("loadedmetadata", yukle);
    el.addEventListener("timeupdate", zaman);
    el.addEventListener("pause", kaydet);
    return () => {
      kaydet();
      el.removeEventListener("loadedmetadata", yukle);
      el.removeEventListener("timeupdate", zaman);
      el.removeEventListener("pause", kaydet);
    };
  }, [dub, v.provider, v.id]);

  // Görüntüye göre doğru Türkçe cümleyi bul ve seslendir
  useEffect(() => {
    const el = video.current;
    if (!el || !dub) return;
    let raf = 0;
    const tick = () => {
      const t = el.currentTime;
      const idx = dub.cues.findIndex((c) => t >= c.start && t < c.end);
      if (idx !== last.current) {
        last.current = idx;
        const c = idx >= 0 ? dub.cues[idx] : null;
        setNow(c);
        if (c && on && !el.paused && hasTr) {
          speakTurkish(c.tr, { voiceURI: voice.defaultUri, rate: 1, volume: 1, onEnd: () => setSpeaking(false) });
          setSpeaking(true);
        } else if (!c || el.paused) {
          stopSpeech();
          setSpeaking(false);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const pause = () => {
      stopSpeech();
      setSpeaking(false);
      last.current = -1;
    };
    el.addEventListener("pause", pause);
    el.addEventListener("seeking", pause);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pause", pause);
      el.removeEventListener("seeking", pause);
    };
  }, [dub, on, hasTr, voice.defaultUri]);

  if (error) return <p role="alert" className="rounded-lg bg-[#fbdcd3] p-4 text-[14px] text-ink">{error}</p>;
  if (!dub) return <div className="grid aspect-video place-items-center rounded-xl bg-black"><Loading text="Altyazı alınıyor ve Türkçeye çevriliyor…" /></div>;

  return (
    <div className="grid gap-2">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
        <video ref={video} src={dub.videoUrl} controls playsInline muted className="size-full" />
        {now && <p className="pointer-events-none absolute inset-x-6 bottom-14 rounded-lg bg-black/80 px-3 py-2 text-center text-[16px] font-semibold text-white">{now.tr}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-[13px] text-white/85">
        <button type="button" className="btn bg-white/10! hover:bg-white/20!" aria-pressed={on} onClick={() => { setOn((x) => !x); stopSpeech(); }}>
          <Icon name={on ? "vol" : "stop"} size={14} />{on ? "Türkçe ses açık" : "Türkçe ses kapalı"}
        </button>
        {devam !== null && <span>Kaldığınız yerden ({Math.floor(devam / 60)}:{String(Math.floor(devam % 60)).padStart(2, "0")}) devam ediliyor</span>}
        <span>
          {speaking ? "Türkçe seslendiriliyor" : "Hazır"} · Kaynak dil: {dub.sourceLang.toUpperCase()}{dub.sourceAuto ? " (otomatik altyazı)" : ""} · Çeviri: {dub.translator === "anahtarsiz" ? "anahtarsız servis" : dub.translator === "deepl" ? "DeepL" : "Google Translate"}
        </span>
        {!hasTr && <span className="w-full rounded-md bg-[#faeadb] px-3 py-2 text-ink">Bu tarayıcıda Türkçe ses motoru yok. Altyazı Türkçe gösteriliyor; ses için Windows’ta “Türkçe (Türkiye)” konuşma sesi ekleyin ya da Chrome/Edge kullanın.</span>}
      </div>
    </div>
  );
}
