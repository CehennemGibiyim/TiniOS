"use client";
import { apiFetch } from "@/lib/localApi";
import { useState } from "react";
import type { Favorite, Note, Source } from "@/lib/types";
import { short, toPos, ZONES, zoneOf } from "@/lib/freq";
import { playOrganism, stop, useAudio } from "@/lib/audio";
import { yakinCanlilar } from "@/lib/yakin";
import { Icon, Thumb } from "../bits";
import { useOs } from "../os/context";
import { KAYNAK_EKLENMEDI_METNI, KAYNAKLAR_ARASTIRMALAR_BASLIGI, NOTLARIM_BASLIGI, SES_YAYINI_YOK_NOTU, YAKIN_CANLILAR_BASLIGI, YAKIN_CANLILAR_NOTU, NOTU_SIL_ETIKETI, YENI_NOT_ETIKETI, YENI_NOT_YER_TUTUCU } from "@/lib/mode";

export function FavButton({ fav }: { fav: Favorite }) {
  const os = useOs();
  const on = os.favorites.some((f) => f.ref === fav.ref);
  return (
    <button type="button" onClick={() => os.toggleFavorite(fav)} aria-pressed={on} aria-label={on ? "Favorilerden çıkar" : "Favorilere ekle"} className={`grid size-11 shrink-0 place-items-center rounded-full hover:bg-wash ${on ? "text-needle" : ""}`}>
      <Icon name="star" size={24} fill={on} />
    </button>
  );
}

/** 7 Hz – 1,3 MHz logaritmik şeritte bir canlının yeri; açık yeşil insan kulağı. */
export function RangeBar({ min, max, color }: { min: number; max: number; color: string }) {
  return (
    <div className="relative h-2.5 rounded-full bg-[#dbe6de]" aria-hidden="true">
      <span className="absolute inset-y-0 bg-[#b9d6c5]" style={{ left: `${toPos(20) * 100}%`, right: `${100 - toPos(20000) * 100}%` }} />
      <span className="absolute inset-y-0 min-w-1.5 rounded-full" style={{ left: `${toPos(min) * 100}%`, width: `${(toPos(max) - toPos(min)) * 100}%`, background: color }} />
    </div>
  );
}

const day = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
export const when = (iso: string) => day.format(new Date(iso));

export function NoteItem({ n }: { n: Note }) {
  const os = useOs();
  return (
    <li className="flex gap-2 py-3">
      <div className="min-w-0 flex-1">
        <p className="whitespace-pre-wrap break-words">{n.body}</p>
        <p className="mt-0.5 text-[12px] text-soft">{when(n.createdAt)}</p>
      </div>
      <button type="button" aria-label={NOTU_SIL_ETIKETI} onClick={() => os.deleteNote(n.id)} className="grid size-9 shrink-0 place-items-center rounded text-soft hover:bg-wash hover:text-ink">
        <Icon name="close" size={16} />
      </button>
    </li>
  );
}

export function Notes({ refKey, label }: { refKey: string; label: string }) {
  const os = useOs();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <section>
      <h3 className="text-[19px] font-bold">{NOTLARIM_BASLIGI}</h3>
      <form
        className="mt-2 grid justify-items-start gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim()) return;
          setBusy(true);
          setErr(null);
          try {
            await os.addNote(refKey, label, text);
            setText("");
          } catch (x) {
            setErr((x as Error).message);
          }
          setBusy(false);
        }}
      >
        <textarea className="field min-h-20" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder={YENI_NOT_YER_TUTUCU} aria-label={YENI_NOT_ETIKETI} />
        {err && <p role="alert" className="text-[13px] text-[#8b2209]">{err}</p>}
        <button className="btn" disabled={busy || !text.trim()}>{busy ? "Kaydediliyor…" : "Notu kaydet"}</button>
      </form>
      <ul className="mt-2 divide-y divide-line">
        {os.notes.filter((n) => n.ref === refKey).map((n) => <NoteItem key={n.id} n={n} />)}
      </ul>
    </section>
  );
}

type Lit = { total: number; items: { title: string; journal: string; year: string; authors: string; cited: number; url: string }[] };

export function Literature({ latin, sources }: { latin: string; sources: Source[] }) {
  const [lit, setLit] = useState<Lit | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const scan = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await apiFetch(`/api/literature?latin=${encodeURIComponent(latin)}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setLit(d);
    } catch (e) {
      setErr((e as Error).message || "Tarama yapılamadı. Yeniden deneyin.");
    }
    setBusy(false);
  };
  return (
    <section>
      <h3 className="text-[19px] font-bold">{KAYNAKLAR_ARASTIRMALAR_BASLIGI}</h3>
      {sources.length > 0 && (
        <ul className="mt-1 grid gap-1.5">
          {sources.map((s) => (
            <li key={s.url}>
              <a className="link" href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
            </li>
          ))}
        </ul>
      )}
      {latin ? (
        <div className="mt-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-line" onClick={scan} disabled={busy}>{busy ? "Taranıyor…" : lit ? "Yeniden tara" : "Güncel makaleleri tara"}</button>
            <a className="btn btn-line" href={`https://scholar.google.com/scholar?q=${encodeURIComponent(`"${latin}" sound frequency Hz`)}`} target="_blank" rel="noreferrer">Google Scholar’da ara</a>
          </div>
          {err && <p role="alert" className="mt-3 text-[14px] text-[#8b2209]">{err}</p>}
          {lit &&
            (lit.items.length ? (
              <>
                <p className="mt-3 text-[13px] text-soft">Europe PMC’de {lit.total.toLocaleString("tr-TR")} yayın bulundu, ilk {lit.items.length} tanesi:</p>
                <ol className="mt-1 divide-y divide-line">
                  {lit.items.map((h) => (
                    <li key={h.url} className="py-2.5">
                      <a className="link font-medium" href={h.url} target="_blank" rel="noreferrer" lang="en">{h.title}</a>
                      <p className="text-[13px] text-soft">{[h.authors, h.journal, h.year].filter(Boolean).join(", ")}{h.cited ? ` · ${h.cited} atıf` : ""}</p>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p className="mt-3 text-[14px]">{SES_YAYINI_YOK_NOTU}</p>
            ))}
        </div>
      ) : (
        !sources.length && <p className="mt-1 text-soft">{KAYNAK_EKLENMEDI_METNI}</p>
      )}
    </section>
  );
}

/** Zirve frekansı verilen değere en yakın arşiv canlıları (aynı canlı hariç). */
export function YakinCanlilar({ peak, haricSlug }: { peak: number; haricSlug?: string }) {
  const os = useOs();
  const au = useAudio();
  const liste = yakinCanlilar({ slug: haricSlug, peak }, os.organisms, 5);
  if (!liste.length) return null;
  return (
    <section>
      <h3 className="text-[19px] font-bold">{YAKIN_CANLILAR_BASLIGI}</h3>
      <p className="mt-1 text-[13px] text-soft">{YAKIN_CANLILAR_NOTU}</p>
      <ul className="mt-1 divide-y divide-line">
        {liste.map((o) => {
          const on = !!au.key?.endsWith(`:${o.slug}`);
          return (
            <li key={o.id} className="flex items-center gap-2 py-2">
              <button type="button" onClick={() => os.show({ kind: "arsiv", slug: o.slug })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <Thumb src={o.thumb} name={o.name} size={40} hz={o.peak} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold leading-tight">{o.name}</span>
                  <span className="block text-[12px] font-medium tabular-nums" style={{ color: ZONES[zoneOf(o.peak)].color }}>{short(o)}</span>
                </span>
              </button>
              <button type="button" aria-label={on ? `${o.name} sesini durdur` : `${o.name} sesini çal`} onClick={() => (on ? stop() : playOrganism(o))} className={`grid size-10 shrink-0 place-items-center rounded-full ${on ? "text-needle" : "text-soft hover:bg-wash hover:text-ink"}`}>
                <Icon name={on ? "stop" : "play"} size={16} fill />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
