"use client";
import { useEffect, useRef } from "react";
import { toPos, zoneOf, ZONES } from "@/lib/freq";
import { level } from "@/lib/audio";

const COLS = 320;
const ROWS = 78;

/** Fotoğraf yoksa: frekansa bağlı halka deseni. */
function pattern(t: number) {
  const g = new Float32Array(COLS * ROWS);
  const k = 5 + t * 30;
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const u = (x / COLS - 0.5) * 1.333;
      const v = y / ROWS - 0.5;
      const r = Math.hypot(u, v);
      const a = Math.atan2(v, u);
      g[y * COLS + x] = Math.max(0, 1 - r * 1.9) * (0.5 + 0.5 * Math.cos(k * r * 6 + Math.cos(a * 6) * 1.6));
    }
  return g;
}

/** Fotoğrafı 4:3 kırpar, griye çevirir, kontrastı gerer. */
function sample(img: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = COLS;
  c.height = ROWS;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  const { naturalWidth: w, naturalHeight: h } = img;
  const cw = Math.min(w, (h * 4) / 3);
  const ch = Math.min(h, (w * 3) / 4);
  x.imageSmoothingQuality = "high";
  x.drawImage(img, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, COLS, ROWS);
  const d = x.getImageData(0, 0, COLS, ROWS).data;
  const g = new Float32Array(COLS * ROWS);
  for (let i = 0; i < g.length; i++) g[i] = 1 - (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255;
  const s = Float32Array.from(g).sort();
  const lo = s[Math.floor(s.length * 0.03)];
  const hi = s[Math.floor(s.length * 0.97)];
  for (let i = 0; i < g.length; i++) g[i] = Math.min(1, Math.max(0, (g[i] - lo) / (hi - lo || 1)));
  return g;
}

type Props = { id: string; image: string | null; hz: number | null; on: boolean; label: string };

export function Portrait({ id, image, hz, on, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const grid = useRef<{ id: string; g: Float32Array } | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const t = toPos(hz ?? 300);
    const waves = 4 + t ** 1.3 * 74;
    const color = hz ? ZONES[zoneOf(hz)].color : "#4a5f54";
    let raf = 0;
    let dead = false;
    let phase = 0;
    let lv = 0;

    const draw = () => {
      const g = grid.current;
      if (!g || g.id !== id) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.round(cv.clientWidth * dpr);
      const H = Math.round(cv.clientHeight * dpr);
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) {
        cv.width = W;
        cv.height = H;
      }
      const c = cv.getContext("2d")!;
      c.clearRect(0, 0, W, H);
      c.fillStyle = color;
      const rh = H / ROWS;
      const amp = rh * (0.3 + lv * 1.5);
      const step = Math.max(1.5, Math.min(3 * dpr, W / waves / 9));
      const n = Math.ceil(W / step);
      const ys = new Float32Array(n + 1);
      const hs = new Float32Array(n + 1);
      c.beginPath();
      for (let r = 0; r < ROWS; r++) {
        const base = (r + 0.5) * rh;
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          const fx = u * (COLS - 1);
          const k = Math.min(COLS - 2, Math.floor(fx));
          const d = g.g[r * COLS + k] * (1 - fx + k) + g.g[r * COLS + k + 1] * (fx - k);
          ys[i] = base + Math.sin(u * waves * 6.2832 - phase + r * 0.12) * amp * (0.35 + d * 0.65);
          hs[i] = rh * (0.05 + d * d * 0.2 + d * 0.22);
        }
        c.moveTo(0, ys[0] - hs[0]);
        for (let i = 1; i <= n; i++) c.lineTo(i * step, ys[i] - hs[i]);
        for (let i = n; i >= 0; i--) c.lineTo(i * step, ys[i] + hs[i]);
        c.closePath();
      }
      c.fill();
    };

    const loop = () => {
      lv += (level() - lv) * 0.25;
      phase += 0.09 + t * 0.22;
      draw();
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (dead) return;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.calm === "1";
      if (on && !still) loop();
      else draw();
    };

    if (grid.current?.id === id) start();
    else if (!image) {
      grid.current = { id, g: pattern(t) };
      start();
    } else {
      cv.getContext("2d")?.clearRect(0, 0, cv.width, cv.height);
      const img = new Image();
      img.onload = () => {
        if (dead) return;
        grid.current = { id, g: sample(img) };
        start();
      };
      img.onerror = () => {
        if (dead) return;
        grid.current = { id, g: pattern(t) };
        start();
      };
      img.src = image;
    }
    const ro = new ResizeObserver(() => draw());
    ro.observe(cv);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [id, image, hz, on]);

  return <canvas ref={ref} role="img" aria-label={`${label} için frekans portresi`} className="block size-full" />;
}
