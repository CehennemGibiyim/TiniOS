"use client";
import { DUYULAN_METNI, FREKANS_KODU_ILK, FREKANS_KODU_SON, GERCEK_METNI, SES_COZULEMEDI_METNI, SES_COZUMLENIYOR_METNI } from "@/lib/mode";
import { useEffect, useRef, useState } from "react";
import { fmt } from "@/lib/freq";
import { COLS, ROWS, spectrogram, type Spec } from "@/lib/analyse";
import { position } from "@/lib/audio";

function paint(cv: HTMLCanvasElement, s: Spec, color: string) {
  cv.width = COLS;
  cv.height = ROWS;
  const c = cv.getContext("2d")!;
  const im = c.createImageData(COLS, ROWS);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  for (let x = 0; x < COLS; x++)
    for (let y = 0; y < ROWS; y++) {
      const v = s.cells[x * ROWS + (ROWS - 1 - y)];
      const i = (y * COLS + x) * 4;
      im.data[i] = r;
      im.data[i + 1] = g;
      im.data[i + 2] = b;
      im.data[i + 3] = 255 * v ** 1.7;
    }
  c.putImageData(im, 0, 0);
}

type Props = {
  /** Kaynak değişince yeniden çizilir */
  id: string;
  /** null: saf ton */
  load: (() => Promise<AudioBuffer>) | null;
  toneHz?: number;
  color: string;
  /** dosya frekansı ÷ gerçek frekans */
  scale?: number;
  heard?: boolean;
  playing: boolean;
};

export function Spectrogram({ id, load, toneHz, color, scale = 1, heard, playing }: Props) {
  const cv = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const loader = useRef(load);
  const [info, setInfo] = useState<{ id: string; lo?: number; hi?: number; dur?: number; error?: boolean } | null>(null);
  const ready = info?.id === id ? info : null;
  useEffect(() => {
    loader.current = load;
  });

  useEffect(() => {
    let dead = false;
    const run = async () => {
      await Promise.resolve();
      const get = loader.current;
      if (!get) {
        const cells = new Float32Array(COLS * ROWS);
        for (let c = 0; c < COLS; c++) for (let d = -1; d <= 1; d++) cells[c * ROWS + ROWS / 2 + d] = d ? 0.6 : 1;
        if (dead || !cv.current) return;
        paint(cv.current, { cells, lo: 1, hi: 1 }, color);
        setInfo({ id, lo: toneHz! / 4, hi: toneHz! * 4 });
        return;
      }
      try {
        const b = await get();
        await new Promise((r) => setTimeout(r, 20));
        if (dead || !cv.current) return;
        const s = spectrogram(b);
        paint(cv.current, s, color);
        setInfo({ id, lo: s.lo / scale, hi: s.hi / scale, dur: b.duration });
      } catch {
        if (!dead) setInfo({ id, error: true });
      }
    };
    void run();
    return () => {
      dead = true;
    };
  }, [id, toneHz, color, scale]);

  const dur = ready?.dur;
  useEffect(() => {
    if (!playing || !dur) return;
    let raf = 0;
    const tick = () => {
      if (head.current) head.current.style.left = `${(position() / dur) * 100}%`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [playing, dur]);

  return (
    <figure data-spec={ready ? (ready.error ? "hata" : "hazir") : "bekliyor"}>
      <div className="flex gap-2">
        <div className="flex w-14 shrink-0 flex-col justify-between py-0.5 text-right text-[11px] leading-none tabular-nums text-soft">
          {ready?.lo ? (
            <>
              <span>{fmt(Math.round(ready.hi!))}</span>
              <span>{fmt(Math.round(Math.sqrt(ready.lo * ready.hi!)))}</span>
              <span>{fmt(Math.round(ready.lo))}</span>
            </>
          ) : null}
        </div>
        <div className="relative h-28 flex-1 overflow-hidden rounded-md bg-wash">
          <canvas ref={cv} className={`block size-full ${ready && !ready.error ? "" : "opacity-0"}`} />
          {!ready && <p className="absolute inset-0 grid place-items-center text-[13px] text-soft">{SES_COZUMLENIYOR_METNI}</p>}
          {ready?.error && <p className="absolute inset-0 grid place-items-center px-4 text-center text-[13px]">{SES_COZULEMEDI_METNI}</p>}
          {playing && dur ? <div ref={head} className="absolute inset-y-0 w-0.5 bg-needle" /> : null}
        </div>
      </div>
      <figcaption className="mt-1.5 pl-16 text-[12px] leading-snug text-soft">{FREKANS_KODU_ILK} {heard ? DUYULAN_METNI : GERCEK_METNI} {FREKANS_KODU_SON}</figcaption>
    </figure>
  );
}
