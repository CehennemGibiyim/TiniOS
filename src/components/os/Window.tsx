"use client";
import { useRef, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from "react";
import { Icon } from "../bits";
import { AppIcon } from "./apps";
import type { AppId } from "./context";

export type Rect = { x: string; y: string; w: string; h: string };
export type WinState = { open: boolean; min: boolean; max: boolean; rect: Rect };
export type Snap = "sol" | "sag" | "tam" | null;
export const SNAP_RECT = { sol: { x: "0px", y: "0px", w: "50%", h: "100%" }, sag: { x: "50%", y: "0px", w: "50%", h: "100%" } };

type Props = {
  id: AppId; title: string; win: WinState; active: boolean; z: number; desk: RefObject<HTMLElement | null>;
  onFocus: () => void; onPatch: (p: Partial<WinState>) => void; onPreview: (s: Snap) => void; children: ReactNode; scrollKey: string;
};
type Mode = "move" | "e" | "s" | "se";

export function Window({ id, title, win, active, z, desk, onFocus, onPatch, onPreview, children, scrollKey }: Props) {
  const el = useRef<HTMLElement>(null);
  const drag = useRef<{ mode: Mode; sx: number; sy: number; l: number; t: number; w: number; h: number; snap: Snap; moved: boolean } | null>(null);

  const down = (mode: Mode, e: PointerEvent<HTMLElement>) => {
    const n = el.current;
    if (e.button !== 0 || (e.target as HTMLElement).closest("button") || !n || window.innerWidth < 1024) return;
    drag.current = { mode, sx: e.clientX, sy: e.clientY, l: n.offsetLeft, t: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight, snap: null, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    const area = desk.current;
    if (!d || !area) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    const box = area.getBoundingClientRect();
    if (!d.moved && win.max && d.mode === "move") {
      // tam ekrandan sürükleyince pencereyi imlecin altında küçült
      d.w = Math.min(820, box.width - 40);
      d.h = box.height * 0.75;
      d.l = e.clientX - box.left - d.w / 2 - dx;
      d.t = -dy;
    }
    d.moved = true;
    const move = d.mode === "move";
    const x = move ? Math.min(box.width - 120, Math.max(120 - d.w, d.l + dx)) : d.l;
    const y = move ? Math.min(box.height - 40, Math.max(0, d.t + dy)) : d.t;
    const w = d.mode === "e" || d.mode === "se" ? Math.max(320, d.w + dx) : d.w;
    const h = d.mode === "s" || d.mode === "se" ? Math.max(240, d.h + dy) : d.h;
    onPatch({ max: false, rect: { x: `min(${x}px, calc(100% - 120px))`, y: `min(${y}px, calc(100% - 40px))`, w: `${w}px`, h: `${h}px` } });
    const px = e.clientX - box.left;
    const snap: Snap = !move ? null : px < 14 ? "sol" : px > box.width - 14 ? "sag" : e.clientY - box.top < 8 ? "tam" : null;
    if (snap !== d.snap) {
      d.snap = snap;
      onPreview(snap);
    }
  };
  const up = () => {
    const s = drag.current?.snap;
    drag.current = null;
    if (!s) return;
    onPreview(null);
    onPatch(s === "tam" ? { max: true } : { rect: SNAP_RECT[s], max: false });
  };
  const handle = (mode: Mode, className: string) => <div className={`absolute hidden touch-none lg:block ${className}`} onPointerDown={(e) => down(mode, e)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-hidden="true" />;
  const ctl = "grid size-8 place-items-center rounded-md hover:bg-[#dde8e0]";

  return (
    <section ref={el} data-app={id} aria-label={title} className="win" data-active={active} data-max={win.max} data-min={win.min} onPointerDownCapture={onFocus} onFocusCapture={onFocus} style={{ "--x": win.rect.x, "--y": win.rect.y, "--w": win.rect.w, "--h": win.rect.h, zIndex: z } as CSSProperties}>
      <div className={`flex h-11 shrink-0 select-none items-center gap-2 border-b border-line pl-3 pr-1.5 lg:touch-none ${active ? "bg-white" : "bg-wash"}`} onPointerDown={(e) => down("move", e)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={() => onPatch({ max: !win.max })}>
        <AppIcon app={id} size={22} />
        <p className={`flex-1 truncate text-[13px] font-semibold ${active ? "" : "text-soft"}`}>{title}</p>
        <button type="button" aria-label={`${title} penceresini küçült`} onClick={() => onPatch({ min: true })} className={ctl}><Icon name="min" size={15} /></button>
        <button type="button" aria-label={win.max ? `${title} penceresini geri al` : `${title} penceresini büyüt`} onClick={() => onPatch({ max: !win.max })} className={`${ctl} hidden lg:grid`}><Icon name="max" size={13} /></button>
        <button type="button" aria-label={`${title} penceresini kapat`} onClick={() => onPatch({ open: false })} className={`${ctl} hover:bg-needle! hover:text-white`}><Icon name="close" size={16} /></button>
      </div>
      <div key={scrollKey} className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      {handle("e", "bottom-3 right-0 top-11 w-1.5 cursor-ew-resize")}
      {handle("s", "bottom-0 left-0 right-3 h-1.5 cursor-ns-resize")}
      {handle("se", "bottom-0 right-0 size-4 cursor-nwse-resize")}
    </section>
  );
}
