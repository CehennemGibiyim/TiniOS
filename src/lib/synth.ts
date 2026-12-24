import type { Synth, SynthEvent } from "./types";

export type Pattern = "surekli" | "darbeli" | "suzulen" | "tikirti";
export const PATTERNS: { id: Pattern; label: string }[] = [
  { id: "surekli", label: "Sürekli (vızıltı, mırlama)" },
  { id: "darbeli", label: "Darbeli (cırlama, havlama)" },
  { id: "suzulen", label: "Süzülen (ıslık, uluma)" },
  { id: "tikirti", label: "Tıkırtı (kısa, geniş bantlı)" },
];

/** Gerçek frekansı duyulabilir aralığa taşıyan 2'nin kuvveti çarpan. */
export function audibleShift(hz: number, lo = 60, hi = 9000) {
  let k = 1;
  while (hz * k < lo) k *= 2;
  while (hz * k > hi) k /= 2;
  return k;
}

export function makeSynth(p: Pattern, min: number, peak: number, max: number): Synth {
  const shift = audibleShift(peak);
  const h = peak * shift < 600 ? [1, 0.6, 0.4, 0.25, 0.15] : [1, 0.15];
  let ev: SynthEvent[];
  if (p === "surekli") ev = [{ t: 0.05, d: 4.7, f: [peak, peak * 1.02, peak * 0.98, peak], h, am: [6, 0.15], a: 0.4, r: 0.6 }];
  else if (p === "darbeli") ev = Array.from({ length: 9 }, (_, i) => ({ t: 0.1 + i * 0.5, d: 0.16, f: [peak, peak * 0.97], h, a: 0.01, r: 0.06 }));
  else if (p === "suzulen") ev = [0.1, 2.5].map((t) => ({ t, d: 2, f: [min, peak, max, peak], h, a: 0.15, r: 0.5 }));
  else ev = Array.from({ length: 12 }, (_, i) => ({ t: 0.1 + i * 0.38, d: 0.025, f: [max, peak], n: 0.4, a: 0.001, r: 0.02 }));
  return { dur: 5, shift, ev };
}

/** Ses modelini tek kanallı PCM olarak üretir. */
export function renderSynth(s: Synth, sr = 44100): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.ceil(s.dur * sr));
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
  for (const e of s.ev) {
    const n = Math.floor(e.d * sr);
    const start = Math.floor(e.t * sr);
    const a = e.a ?? 0.02;
    const r = e.r ?? 0.05;
    const h = e.h ?? [1];
    const norm = 1 / h.reduce((x, y) => x + y, 0);
    const noise = e.n ?? 0;
    let ph = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < n && start + i < out.length; i++) {
      const u = i / n;
      const t = i / sr;
      const x = u * (e.f.length - 1);
      const k = Math.min(Math.floor(x), e.f.length - 2);
      const f = (e.f.length === 1 ? e.f[0] : e.f[k] + (e.f[k + 1] - e.f[k]) * (0.5 - 0.5 * Math.cos(Math.PI * (x - k)))) * s.shift;
      ph += (2 * Math.PI * f) / sr;
      let v = 0;
      for (let m = 0; m < h.length; m++) if (f * (m + 1) < sr / 2.2) v += h[m] * Math.sin(ph * (m + 1) + m * 0.7);
      v *= norm;
      if (noise) {
        // merkez frekansta rezonanslı gürültü
        const w = (2 * Math.PI * Math.min(f, sr / 2.5)) / sr;
        const q = 0.93;
        const y = rnd() * 0.2 + 2 * q * Math.cos(w) * b1 - q * q * b2;
        b2 = b1;
        b1 = y;
        v = v * (1 - noise) + y * noise;
      }
      let env = Math.min(1, t / a, (e.d - t) / r);
      env = Math.max(0, env);
      env = env * env * (3 - 2 * env);
      if (e.am) env *= 1 - e.am[1] * (0.5 + 0.5 * Math.cos(2 * Math.PI * e.am[0] * t));
      out[start + i] += v * env * (e.g ?? 1);
    }
  }
  return out;
}
