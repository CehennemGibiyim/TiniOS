"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Organism } from "@/lib/types";
import { F_MAX, F_MIN, fmt, hzParts, short, stretch, toHz, toPos, ZONES, zoneOf } from "@/lib/freq";
import { playOrganism, stop, sweep, useAudio, waveform } from "@/lib/audio";
import { audibleShift } from "@/lib/synth";
import { Icon } from "../bits";
import { useOs } from "../os/context";
import { DINLE_METNI, dakikaMetni, CEVRESINDE_YASAYANLAR_METNI, FREKANS_KADRANI_ETIKETI, KAPALI_SECENEGI, KALAN_ETIKETI, RADYO_HZ_YER_TUTUCU, RADYO_UYKU_NOTU, UYKU_ZAMANLAYICISI_ETIKETI } from "@/lib/mode";
import { Near } from "./Near";

const MARKS = [10, 100, 1000, 10000, 100000, 1000000];
const MINOR = [1, ...MARKS].flatMap((m) => [2, 3, 4, 5, 6, 7, 8, 9].map((k) => k * m)).filter((h) => h > F_MIN && h < F_MAX);

export function Radio() {
  const os = useOs();
  const au = useAudio();
  const [own, setOwn] = useState(440);
  const [uyku, setUyku] = useState(0);
  const [kalan, setKalan] = useState(0);
  useEffect(() => {
    if (!uyku) return;
    const bitis = Date.now() + uyku * 60000;
    const iv = setInterval(() => {
      const k = Math.max(0, Math.round((bitis - Date.now()) / 1000));
      setKalan(k);
      if (k <= 0) {
        stop();
        setUyku(0);
        clearInterval(iv);
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [uyku]);
  const [text, setText] = useState("");
  const hz = au.hz ?? own;
  const z = ZONES[zoneOf(hz)];
  const [num, unit] = hzParts(hz);
  const tune = (v: number) => {
    const f = Math.min(F_MAX, Math.max(F_MIN, v));
    setOwn(f);
    sweep(f);
  };
  const k = audibleShift(hz, 20, 16000);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] min-h-full content-start gap-5 bg-ink p-4 text-white @3xl:p-6">
      <header className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => (au.key ? stop() : tune(own))} aria-label={au.key ? "Sesi durdur" : "Tonu çal"} className="grid size-16 shrink-0 place-items-center rounded-full bg-needle hover:bg-[#c23110]">
          <Icon name={au.key ? "stop" : "play"} size={24} fill />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="text-[13px] font-semibold text-white/85">{au.key && au.key !== "radyo" ? au.label : "Frekans Radyosu"}</h2>
          <p className="whitespace-nowrap text-[48px] font-bold leading-none tabular-nums @3xl:text-[64px]" style={{ fontStretch: stretch(hz), color: z.light }}>
            {num} <span className="text-[0.4em]">{unit}</span>
          </p>
          <p className="mt-1 text-[13px] text-white/80">{z.label}. {au.key === "radyo" && k !== 1 ? `Duyabilmeniz için ${fmt(hz * k)} olarak çalınıyor.` : z.hint + "."}</p>
        </div>
      </header>

      <Scope color={z.light} />
      <Dial organisms={os.organisms} hz={hz} onSweep={tune} onPick={(o) => playOrganism(o)} />

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Number(text.replace(",", "."));
          if (v > 0) tune(v);
        }}
      >
        <label className="flex items-center gap-2 text-[13px] font-semibold">
          İstediğiniz frekans
          <input className="field w-36!" inputMode="decimal" value={text} onChange={(e) => setText(e.target.value)} placeholder={RADYO_HZ_YER_TUTUCU} />
          Hz
        </label>
        <button className="btn bg-white! text-ink!">{DINLE_METNI}</button>
        <p className="basis-full text-[12px] text-white/75">{fmt(F_MIN)} ile {fmt(F_MAX)} arasını seçebilirsiniz. Kulağın duyamadıkları ikiye katlanarak ya da bölünerek duyulur yapılır.</p>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <label className="flex items-center gap-2 font-semibold">
          Uyku zamanlayıcısı
          <select className="field w-auto py-1" value={uyku} onChange={(e) => setUyku(Number(e.target.value))} aria-label={UYKU_ZAMANLAYICISI_ETIKETI}>
            <option value={0}>{KAPALI_SECENEGI}</option>
            <option value={5}>{dakikaMetni(5)}</option>
            <option value={10}>{dakikaMetni(10)}</option>
            <option value={15}>{dakikaMetni(15)}</option>
            <option value={30}>{dakikaMetni(30)}</option>
          </select>
        </label>
        {uyku > 0 && <span className="tabular-nums text-white/80">{KALAN_ETIKETI} {Math.floor((kalan || uyku * 60) / 60)}:{String((kalan || uyku * 60) % 60).padStart(2, "0")}</span>}
        <span className="basis-full text-[12px] text-white/60">{RADYO_UYKU_NOTU}</span>
      </div>

      <section>
        <h3 className="mb-2 text-[15px] font-bold">{fmt(hz)} {CEVRESINDE_YASAYANLAR_METNI}</h3>
        <Near hz={hz} dark />
      </section>
    </div>
  );
}

function Scope({ color }: { color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const cv = ref.current;
      if (cv) {
        const W = cv.clientWidth;
        const H = cv.clientHeight;
        if (cv.width !== W || cv.height !== H) {
          cv.width = W;
          cv.height = H;
        }
        const c = cv.getContext("2d")!;
        c.clearRect(0, 0, W, H);
        const w = waveform();
        c.strokeStyle = color;
        c.lineWidth = 2;
        c.beginPath();
        let start = 0;
        if (w) for (let i = 1; i < w.length / 2; i++) if (w[i - 1] < 0 && w[i] >= 0) { start = i; break; }
        for (let x = 0; x <= W; x += 2) {
          const v = w ? w[start + Math.floor((x / W) * (w.length / 2 - 1))] : 0;
          c.lineTo(x, H / 2 - Math.max(-1, Math.min(1, v * 1.8)) * (H / 2 - 4));
        }
        c.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [color]);
  return <canvas ref={ref} className="h-20 w-full rounded-lg bg-black/25" aria-hidden="true" />;
}

function Dial({ organisms, hz, onSweep, onPick }: { organisms: Organism[]; hz: number; onSweep: (hz: number) => void; onPick: (o: Organism) => void }) {
  const bar = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const [hover, setHover] = useState<Organism | null>(null);
  const at = (e: PointerEvent) => {
    const r = bar.current!.getBoundingClientRect();
    return { p: (e.clientX - r.left) / r.width, w: r.width };
  };
  const near = (p: number, w: number, px: number) => {
    let best: Organism | null = null;
    let d = px / w;
    for (const o of organisms) {
      const q = Math.abs(toPos(o.peak) - p);
      if (q < d) {
        d = q;
        best = o;
      }
    }
    return best;
  };
  const key = (e: KeyboardEvent) => {
    const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (n) {
      e.preventDefault();
      onSweep(hz * 2 ** ((n * (e.shiftKey ? 12 : 1)) / 12));
    }
  };
  return (
    <div
      ref={bar} role="slider" tabIndex={0} aria-label={FREKANS_KADRANI_ETIKETI} aria-valuemin={F_MIN} aria-valuemax={F_MAX} aria-valuenow={Math.round(hz)} aria-valuetext={fmt(hz)} onKeyDown={key}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        drag.current = { x: e.clientX, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const { p, w } = at(e);
        setHover(near(p, w, 8));
        const d = drag.current;
        if (!d) return;
        if (Math.abs(e.clientX - d.x) > 4) d.moved = true;
        if (d.moved) onSweep(toHz(p));
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d) return;
        const { p, w } = at(e);
        const o = near(p, w, d.moved ? 4 : 10);
        if (o) onPick(o);
        else onSweep(toHz(p));
      }}
      onPointerCancel={() => (drag.current = null)}
      onPointerLeave={() => setHover(null)}
      className="relative mx-2 h-[104px] cursor-ew-resize touch-none select-none"
    >
      <div className="absolute bottom-[26px] top-[26px] rounded-sm bg-[#1f4434]" style={{ left: `${toPos(20) * 100}%`, width: `${(toPos(20000) - toPos(20)) * 100}%` }} />
      {MINOR.map((h) => <span key={h} className="absolute bottom-[20px] h-1.5 w-px bg-white/35" style={{ left: `${toPos(h) * 100}%` }} />)}
      {MARKS.map((h) => <span key={`t${h}`} className="absolute bottom-[17px] h-[9px] w-px bg-white/80" style={{ left: `${toPos(h) * 100}%` }} />)}
      {MARKS.map((h) => <span key={h} className="absolute bottom-0 -translate-x-1/2 whitespace-nowrap text-[11px] tabular-nums text-white/85" style={{ left: `${toPos(h) * 100}%` }}>{fmt(h)}</span>)}
      {organisms.map((o, i) => <span key={o.id} className="absolute bottom-[26px] w-[3px] -translate-x-1/2 rounded-t-sm" style={{ left: `${toPos(o.peak) * 100}%`, height: hover?.id === o.id ? 48 : 16 + ((i * 7) % 5) * 6, background: ZONES[zoneOf(o.peak)].light }} />)}
      <span className="absolute bottom-[14px] top-[22px] w-0.5 -translate-x-1/2 bg-needle shadow-[0_0_0_1px_#10231a]" style={{ left: `${toPos(hz) * 100}%` }} />
      {hover && (
        <span className="pointer-events-none absolute top-0 whitespace-nowrap text-[12px] font-semibold" style={{ left: `${toPos(hover.peak) * 100}%`, transform: `translateX(-${toPos(hover.peak) * 100}%)` }}>
          {hover.name} · {short(hover)}
        </span>
      )}
    </div>
  );
}
