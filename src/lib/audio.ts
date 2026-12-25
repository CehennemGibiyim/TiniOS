"use client";
import { useSyncExternalStore } from "react";
import type { Organism, SoundKind } from "./types";
import { dinlemeKaydet } from "./dinleme";
import { STATIK, yolda } from "./mode";
import { sesYedegi } from "./medya-remote";
import { audibleShift, renderSynth } from "./synth";

/** key: "kayit:slug" | "model:slug" | "ton:slug" | "dunya:url" | "radyo" */
type State = { key: string | null; label: string; hz: number | null; loading: boolean; error: string | null; volume: number };
const initial: State = { key: null, label: "", hz: null, loading: false, error: null, volume: 0.6 };
let state = initial;
const subs = new Set<() => void>();
const set = (p: Partial<State>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f());
};
export const useAudio = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
    () => initial,
  );

let ctx: AudioContext | null = null;
let master: GainNode;
let analyser: AnalyserNode;
let stopCurrent: (() => void) | null = null;
let htmlAudio: HTMLAudioElement | null = null;
let osc: { node: OscillatorNode; gain: GainNode } | null = null;
let startedAt = 0;
let duration = 0;
let rate = 1;
let token = 0;
let wave: Float32Array<ArrayBuffer>;

function context() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = state.volume ** 2;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.ratio.value = 12;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    wave = new Float32Array(analyser.fftSize);
    master.connect(limiter).connect(ctx.destination);
  }
  void ctx.resume();
  return ctx;
}

const buffers = new Map<string, Promise<AudioBuffer>>();
function memo(key: string, make: () => Promise<AudioBuffer>) {
  let p = buffers.get(key);
  if (!p) {
    p = make();
    p.catch(() => buffers.delete(key));
    buffers.set(key, p);
  }
  return p;
}
export const decode = (data: ArrayBuffer) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data);

/**
 * Kaydı çözer. Önce verilen adres (yerel dosya ya da aracı), olmazsa aynı
 * kaydın Wikimedia Commons'taki gerçek dosyası denenir — yerel `/ses/...`
 * dosyaları depoda yokken de kayıt çalınır. Biçim çözümlenemezse sıradaki
 * adaya geçilir.
 */
export const loadUrl = (url: string) =>
  memo(url, async () => {
    const adaylar = [yolda(url)];
    const uzak = sesYedegi(url);
    if (uzak) {
      if (!STATIK) adaylar.push(yolda(`/api/medya?u=${encodeURIComponent(uzak)}`));
      adaylar.push(uzak);
    }
    let sonHata: unknown = null;
    for (const a of [...new Set(adaylar)]) {
      try {
        const res = await fetch(a);
        if (!res.ok) continue;
        return await decode(await res.arrayBuffer());
      } catch (e) {
        sonHata = e;
      }
    }
    throw sonHata ?? new Error("Kayıt indirilemedi");
  });

/** Kayıt ya da model tamponu; spektrogram da aynı tamponu okur. */
export function getBuffer(o: Organism, kind: "kayit" | "model"): Promise<AudioBuffer> {
  if (kind === "kayit" && o.recording) return loadUrl(o.recording.url);
  return memo(`model:${o.slug}:${o.synth.dur}:${o.peak}`, async () => {
    const pcm = renderSynth(o.synth);
    const b = new OfflineAudioContext(1, 1, 44100).createBuffer(1, pcm.length, 44100);
    b.copyToChannel(pcm, 0);
    return b;
  });
}

function peakOf(b: AudioBuffer) {
  const d = b.getChannelData(0);
  let m = 0.001;
  for (let i = 0; i < d.length; i += 3) m = Math.max(m, Math.abs(d[i]));
  return m;
}

/** Tiz tonlar kulağa daha gür gelir; onları kıs. */
const toneGain = (hz: number) => (hz > 6000 ? 0.12 : hz > 2000 ? 0.16 : hz > 500 ? 0.26 : 0.5);

function fadeNode(c: AudioContext, target: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, c.currentTime);
  g.gain.linearRampToValueAtTime(target, c.currentTime + 0.04);
  g.connect(master);
  g.connect(analyser);
  return g;
}
function fadeOut(c: AudioContext, g: GainNode, node: AudioScheduledSourceNode) {
  g.gain.cancelScheduledValues(c.currentTime);
  g.gain.setTargetAtTime(0, c.currentTime, 0.025);
  node.stop(c.currentTime + 0.2);
}

export function stop() {
  token++;
  stopCurrent?.();
  stopCurrent = null;
  htmlAudio?.pause();
  htmlAudio = null;
  osc = null;
  set({ key: null, hz: null, loading: false, label: "" });
}

export async function playBuffer(key: string, label: string, hz: number | null, load: () => Promise<AudioBuffer>, speed = 1, fallbackUrl?: string) {
  stop();
  const mine = token;
  const c = context();
  set({ key, label, hz, loading: true, error: null });
  try {
    const b = await load();
    if (mine !== token) return;
    const src = c.createBufferSource();
    src.buffer = b;
    src.loop = true;
    rate = speed;
    src.playbackRate.value = speed;
    const g = fadeNode(c, Math.min(12, 0.75 / peakOf(b)));
    src.connect(g);
    src.start();
    startedAt = c.currentTime;
    duration = b.duration;
    stopCurrent = () => fadeOut(c, g, src);
    set({ loading: false });
  } catch {
    if (mine !== token) return;
    // Tarayıcı biçimi çözümleyemedi (ör. Ogg) ya da kayıt indirilemedi:
    // kayıt yine de HTMLAudio ile çalınır; yalnızca ölçüm/spektrogram yapılamaz.
    let caldi = false;
    if (fallbackUrl) {
      try {
        htmlAudio = new Audio(fallbackUrl);
        htmlAudio.loop = true;
        htmlAudio.playbackRate = speed;
        await htmlAudio.play();
        if (mine !== token) {
          htmlAudio.pause();
          return;
        }
        duration = htmlAudio.duration || 0;
        stopCurrent = () => htmlAudio?.pause();
        caldi = true;
      } catch {
        caldi = false;
      }
    }
    if (mine === token) {
      if (caldi) set({ loading: false, error: null });
      else set({ key: null, hz: null, loading: false, error: "Bu ses açılamadı. Kayıt bulunamadı ya da tarayıcınız bu biçimi desteklemiyor. “Ses modeli” sekmesinden model sesi dinleyebilirsiniz." });
    }
  }
}

function tone(hz: number) {
  const c = context();
  const f = hz * audibleShift(hz, 20, 16000);
  if (osc) {
    osc.node.frequency.setTargetAtTime(f, c.currentTime, 0.015);
    osc.gain.gain.setTargetAtTime(toneGain(f), c.currentTime, 0.03);
    return;
  }
  const node = c.createOscillator();
  node.frequency.value = f;
  const gain = fadeNode(c, toneGain(f));
  node.connect(gain);
  node.start();
  duration = 0;
  osc = { node, gain };
  stopCurrent = () => fadeOut(c, gain, node);
}

export function playTone(hz: number, key: string, label: string) {
  stop();
  tone(hz);
  set({ key, label, hz, error: null });
}

/** Kadranda serbest gezinme: verilen Hz'i saf ton olarak çalar. */
export function sweep(hz: number) {
  if (state.key !== "radyo") stop();
  tone(hz);
  set({ key: "radyo", label: "Serbest ton", hz, error: null });
}

export function playOrganism(o: Organism, kind: SoundKind = o.recording ? "kayit" : "model") {
  dinlemeKaydet(o.slug);
  if (kind === "ton") return playTone(o.peak, `ton:${o.slug}`, o.name);
  const yedek =
    kind === "kayit" && o.recording
      ? STATIK
        ? (sesYedegi(o.recording.url) ?? yolda(o.recording.url))
        : yolda(o.recording.url)
      : undefined;
  void playBuffer(`${kind}:${o.slug}`, o.name, o.peak, () => getBuffer(o, kind), kind === "kayit" ? (o.recording?.rate ?? 1) : 1, yedek);
}

export function setVolume(v: number) {
  if (ctx) master.gain.setTargetAtTime(v * v, ctx.currentTime, 0.02);
  set({ volume: v });
}

/** Çalan sesin anlık dalga biçimi (yoksa null) */
export function waveform() {
  if (!ctx || !state.key) return null;
  analyser.getFloatTimeDomainData(wave);
  return wave;
}

export function level() {
  const w = waveform();
  if (!w) return 0;
  let s = 0;
  for (const v of w) s += v * v;
  return Math.min(1, Math.sqrt(s / w.length) * 2.6);
}

/** Tampon içindeki konum, saniye */
export function position() {
  if (!ctx || !duration || state.loading) return 0;
  return ((ctx.currentTime - startedAt) * rate) % duration;
}
