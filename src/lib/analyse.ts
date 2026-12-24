function fft(re: Float32Array, im: Float32Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let l = 2; l <= n; l <<= 1) {
    const a = (-2 * Math.PI) / l;
    for (let k = 0; k < l / 2; k++) {
      const c = Math.cos(a * k);
      const s = Math.sin(a * k);
      for (let i = k; i < n; i += l) {
        const v = i + l / 2;
        const tr = re[v] * c - im[v] * s;
        const ti = re[v] * s + im[v] * c;
        re[v] = re[i] - tr;
        im[v] = im[i] - ti;
        re[i] += tr;
        im[i] += ti;
      }
    }
  }
}

function power(x: Float32Array, start: number, n: number, re: Float32Array, im: Float32Array) {
  for (let i = 0; i < n; i++) {
    re[i] = (x[start + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
    im[i] = 0;
  }
  fft(re, im);
  const p = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) p[i] = re[i] * re[i] + im[i] * im[i];
  return p;
}

export const COLS = 420;
export const ROWS = 110;
export type Spec = { cells: Float32Array; lo: number; hi: number };

/** Logaritmik frekans eksenli spektrogram; sesin enerjisinin bulunduğu banda kırpılır. */
export function spectrogram(b: AudioBuffer): Spec {
  const N = 2048;
  const x = b.getChannelData(0);
  const bins = N / 2;
  const mag = new Float32Array(COLS * bins);
  const avg = new Float64Array(bins);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const hop = Math.max(1, (x.length - N) / (COLS - 1));
  for (let c = 0; c < COLS; c++) {
    const p = power(x, Math.floor(c * hop), N, re, im);
    mag.set(p, c * bins);
    for (let i = 0; i < bins; i++) avg[i] += p[i];
  }
  const hz = b.sampleRate / N;
  const top = avg.reduce((m, v, i) => (i > 1 ? Math.max(m, v) : m), 0);
  let i0 = 2;
  let i1 = bins - 1;
  while (i0 < bins - 2 && avg[i0] < top * 0.012) i0++;
  while (i1 > i0 + 1 && avg[i1] < top * 0.004) i1--;
  const lo = Math.max(hz * 1.5, (i0 * hz) / 1.5);
  const hi = Math.min(b.sampleRate / 2, Math.max(i1 * hz * 1.35, lo * 4));
  const cells = new Float32Array(COLS * ROWS);
  let peak = 0;
  for (let c = 0; c < COLS; c++)
    for (let r = 0; r < ROWS; r++) {
      const f0 = (lo * (hi / lo) ** (r / ROWS)) / hz;
      const f1 = (lo * (hi / lo) ** ((r + 1) / ROWS)) / hz;
      let v = 0;
      if (f1 - f0 < 1) {
        const k = Math.floor(f0);
        v = mag[c * bins + k] * (1 - f0 + k) + mag[c * bins + Math.min(bins - 1, k + 1)] * (f0 - k);
      } else for (let k = Math.floor(f0); k < f1 && k < bins; k++) v = Math.max(v, mag[c * bins + k]);
      cells[c * ROWS + r] = v;
      peak = Math.max(peak, v);
    }
  for (let i = 0; i < cells.length; i++) cells[i] = Math.max(0, 1 + Math.log10(cells[i] / (peak || 1) + 1e-9) / 4.2);
  return { cells, lo, hi };
}

/** sure: ses arka plandan net ayrışıyor mu (uğultu ve gürültü değil) */
export type Measure = { peak: number; low: number; high: number; spectrum: number[]; sure: boolean };

/**
 * Sürekli ton nerede arka plan sayılır:
 * "low" 1 kHz altında (motor ve elektrik uğultusu), "none" hiçbir yerde (kanat vızıltısı canlının kendi sesidir),
 * "all" her yerde (yarasa gibi yalnızca kısa darbelerle seslenenler).
 */
export type SteadyNoise = "low" | "none" | "all";
/** Kaydın taşıyabildiği en üst dilim aday sayılmaz: orada cihazın kendi gürültüsü birikir */
const TOP_GUARD = 0.85;
/** Oktav başına bant sayısı */
const BPO = 6;
/** Bu frekansın altında yalnızca dar bantlı (tonal) sesler kabul edilir: rüzgâr ve trafik uğultusu geniş bantlıdır. */
const TONAL_BELOW = 1000;
const NARROW = 8;
const RISE = 4;
const med3 = (a: number, b: number, c: number) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));

/**
 * Kayıttaki canlı sesinin baskın frekansı ve dolaştığı aralık.
 * Her an için uğultudan ayrışan en güçlü bant bulunur; sonra bu anların enerjiyle
 * ağırlıklı dağılımının tepe noktası alınır. Hiçbir an ayrışmıyorsa en güçlü
 * frekans "emin değil" işaretiyle döner.
 * steadyNoise: kaydın çoğunda süren tonun arka plan sayılacağı bölge.
 */
export function measure(b: Pick<AudioBuffer, "getChannelData" | "sampleRate">, minHz = 80, steadyNoise: SteadyNoise = "low"): Measure | null {
  const N = 8192;
  const bins = N / 2;
  const x = b.getChannelData(0);
  const hz = b.sampleRate / N;
  const k0 = Math.max(2, Math.ceil(minHz / hz));
  const hop = Math.max(N / 2, Math.ceil((x.length - N) / 400));
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  const frames: { p: Float32Array; e: number }[] = [];
  for (let s = 0; s === 0 || s + N <= x.length; s += hop) {
    const p = power(x, s, N, re, im);
    let e = 0;
    for (let k = k0; k < bins; k++) e += p[k];
    frames.push({ p, e });
  }
  const byEnergy = [...frames].sort((a, c) => c.e - a.e);
  const mean = (list: typeof frames) => {
    const out = new Float64Array(bins);
    for (const f of list) for (let k = 0; k < bins; k++) out[k] += f.p[k] / list.length;
    return out;
  };
  const loud = mean(byEnergy.slice(0, Math.max(1, Math.round(frames.length * 0.35))));
  const quiet = mean(byEnergy.slice(-Math.max(1, Math.round(frames.length * 0.1))));
  const sum = (a: Float64Array) => a.reduce((t, v, k) => (k >= k0 ? t + v : t), 0);
  /** Kayıtta sessiz anlar var: durağan arka plan (dere, hışırtı, cızırtı) ayrılabilir */
  const dynamic = frames.length >= 10 && sum(quiet) < sum(loud) * 0.3;
  if (dynamic) for (let k = 0; k < bins; k++) loud[k] = Math.max(0, loud[k] - quiet[k]);
  if (!(sum(loud) > 1e-6)) return null;

  // Logaritmik bantlar: en alttaki dört bant yalnızca komşu olarak kullanılır
  const f0 = minHz / 2 ** (4 / BPO);
  const nb = Math.floor(BPO * Math.log2(b.sampleRate / 2 / f0));
  const edge = (i: number) => (f0 * 2 ** (i / BPO)) / hz;
  const range = (i: number): [number, number] => {
    const lo = Math.ceil(edge(i));
    const hi = Math.min(bins - 2, Math.ceil(edge(i + 1)) - 1);
    return hi >= lo ? [lo, hi] : [Math.max(1, Math.min(bins - 2, Math.round((edge(i) + edge(i + 1)) / 2))), -1];
  };
  const ranges = Array.from({ length: nb }, (_, i) => range(i));
  const toBands = (p: ArrayLike<number>, out: Float64Array) => {
    for (let i = 0; i < nb; i++) {
      const [lo, hi] = ranges[i];
      if (hi < 0) out[i] = p[lo];
      else {
        let t = 0;
        for (let k = lo; k <= hi; k++) t += p[k];
        out[i] = t / (hi - lo + 1);
      }
    }
  };
  const floor = new Float64Array(nb);
  toBands(quiet, floor);
  const tonalBands = Math.min(nb, Math.max(0, Math.ceil(BPO * Math.log2(TONAL_BELOW / f0))));
  const banded = frames.map(({ p }) => {
    const out = new Float64Array(nb);
    toBands(p, out);
    return out;
  });
  // Pes bölgede kaydın çoğunda süren ton (motor, elektrik uğultusu) arka plandır: bandın kendi alt seviyesi çıkarılır
  const steady = new Float64Array(nb);
  const steadyBands = steadyNoise === "all" ? nb : steadyNoise === "low" ? tonalBands : 0;
  const last = Math.min(nb, Math.floor(BPO * Math.log2((TOP_GUARD * b.sampleRate) / 2 / f0)));
  if (frames.length >= 8)
    for (let i = 0; i < steadyBands; i++) {
      const levels = banded.map((v) => v[i]).sort((a, c) => a - c);
      steady[i] = levels[Math.floor(levels.length * 0.35)];
    }
  const votes: { f: number; w: number; band: number }[] = [];
  for (let t = 0; t < frames.length; t++) {
    const p = frames[t].p;
    const bp = banded[t];
    let best = -1;
    let weight = 0;
    for (let i = 4; i < last; i++) {
      const w = i < steadyBands ? bp[i] - 2 * steady[i] : dynamic ? bp[i] - 2 * floor[i] : bp[i];
      // alttaki banttan zayıfsa daha pes bir sesin eteğidir
      if (!(w > weight) || !(bp[i] > 1e-12) || bp[i] < bp[i - 1]) continue;
      const narrow = i + 4 < nb && bp[i] >= NARROW * med3(bp[i - 4], bp[i - 3], bp[i - 2]) && bp[i] >= NARROW * med3(bp[i + 2], bp[i + 3], bp[i + 4]);
      let ok = narrow;
      if (!ok && i >= tonalBands) {
        // kendinden alçak iki oktavdaki en düşük seviyenin belirgin üstünde mi
        let low = Infinity;
        for (let j = Math.max(0, i - 2 * BPO); j <= i - 2; j++) low = Math.min(low, bp[j]);
        ok = bp[i] >= RISE * low;
      }
      if (ok) {
        best = i;
        weight = w;
      }
    }
    if (best < 0) continue;
    const [lo, hi] = ranges[best];
    let pk = lo;
    for (let k = lo; k <= hi; k++) if (p[k] > p[pk]) pk = k;
    const [l, m, r] = [p[pk - 1], p[pk], p[pk + 1]].map((v) => Math.log(v + 1e-20));
    votes.push({ f: (pk + Math.max(-0.5, Math.min(0.5, (l - r) / (2 * (l - 2 * m + r)) || 0))) * hz, w: weight, band: best });
  }

  const top = b.sampleRate / 2;
  let maxLoud = 0;
  let pk = k0;
  for (let k = k0; k < bins - 1; k++) {
    if (loud[k] > loud[pk]) pk = k;
    maxLoud = Math.max(maxLoud, loud[k]);
  }
  const spectrum = Array.from({ length: 96 }, (_, i) => {
    const a = Math.floor((minHz * (top / minHz) ** (i / 96)) / hz);
    const z = Math.ceil((minHz * (top / minHz) ** ((i + 1) / 96)) / hz);
    let v = 0;
    for (let k = Math.max(1, a); k < z && k < bins; k++) v = Math.max(v, loud[k]);
    return +Math.sqrt(v / maxLoud).toFixed(3);
  });

  if (!votes.length) {
    // Ayrışan ses yok: yalnızca en güçlü frekansı bildir
    const total = sum(loud);
    let acc = 0;
    let low = k0;
    let high = bins - 1;
    for (let k = k0; k < bins; k++) {
      if (acc < total * 0.05) low = k;
      acc += loud[k];
      if (acc >= total * 0.95) {
        high = k;
        break;
      }
    }
    return { peak: pk * hz, low: low * hz, high: high * hz, spectrum, sure: false };
  }

  const hist = new Float64Array(nb);
  let all = 0;
  for (const v of votes) {
    hist[v.band] += v.w;
    all += v.w;
  }
  const near = (i: number) => (hist[i - 1] ?? 0) + hist[i] + (hist[i + 1] ?? 0);
  let mode = 0;
  for (let i = 1; i < nb; i++) if (near(i) > near(mode)) mode = i;
  let left = mode;
  let right = mode;
  while (left > 0 && near(left - 1) >= near(mode) * 0.1) left--;
  while (right < nb - 1 && near(right + 1) >= near(mode) * 0.1) right++;
  /** Ağırlıklı yüzdelik */
  const quantile = (list: typeof votes, q: number) => {
    const sorted = [...list].sort((a, c) => a.f - c.f);
    const total = sorted.reduce((t, v) => t + v.w, 0);
    let acc = 0;
    for (const v of sorted) {
      acc += v.w;
      if (acc >= total * q) return v.f;
    }
    return sorted[sorted.length - 1].f;
  };
  const cluster = votes.filter((v) => v.band >= left - 1 && v.band <= right + 1);
  const share = cluster.reduce((t, v) => t + v.w, 0) / all;
  const peak = quantile(votes.filter((v) => Math.abs(v.band - mode) <= 1), 0.5);
  const low = quantile(cluster, 0.05);
  // Arama tabanına yapışık sonuç: gerçek tepe tabanın altında olabilir
  const hugging = peak < minHz * 2 ** (1 / BPO) || (low < minHz * 2 ** (1 / BPO) && peak < minHz * 2 ** (2 / BPO));
  return { peak, low, high: quantile(cluster, 0.95), spectrum, sure: !hugging && cluster.length >= Math.max(3, Math.ceil(frames.length * 0.03)) && share >= 0.5 };
}
