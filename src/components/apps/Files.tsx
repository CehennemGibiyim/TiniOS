"use client";
import { useState } from "react";

/** Ölçümleri Türkçe Excel uyumlu (noktalı virgül, BOM) CSV metnine çevirir. */
function olcumCsv(liste: readonly Measurement[]): string {
  const kacis = (v: string | number) => `"${String(v).split('"').join('""')}"`;
  const satirlar = [["Tarih", "Etiket", "Zirve (Hz)", "Alt (Hz)", "Üst (Hz)", "Kaynak", "Bağlantı"].join(";")];
  for (const m of liste) {
    satirlar.push([m.createdAt, m.label, m.peak, m.low, m.high, m.source, m.ref ?? ""].map(kacis).join(";"));
  }
  return "﻿" + satirlar.join("\r\n");
}
import { fmt, short, ZONES, zoneOf } from "@/lib/freq";
import { playTone } from "@/lib/audio";
import { cubukYukseklikleri } from "@/lib/cizim";
import { AC_METNI, DUVAR_YAP_METNI, KLASOR_NOTU, OLCUMLERI_INDIR_CSV_METNI, TONU_CAL_METNI, KLASORLER_ETIKETI, OLCUMU_SIL_ETIKETI, ozelDuvarYaz } from "@/lib/mode";
import { Icon, Thumb } from "../bits";
import { selectionOf, useOs } from "../os/context";
import { NoteItem, when } from "./parts";

import type { Measurement } from "@/lib/types";

type Folder = "fav" | "not" | "olcum" | "ekli";
const SOURCE = { mikrofon: "Mikrofon", dosya: "Ses dosyası", kayit: "Dünya kaydı" };

export function Files() {
  const os = useOs();
  const [folder, setFolder] = useState<Folder>("fav");
  const own = os.organisms.filter((o) => o.own);
  const noteRefs = [...new Set(os.notes.map((n) => n.ref))];
  const folders: [Folder, string, number][] = [["fav", "Favoriler", os.favorites.length], ["not", "Notlar", os.notes.length], ["olcum", "Ölçümler", os.measurements.length], ["ekli", "Eklediklerim", own.length]];
  const openRef = (ref: string, label: string) => {
    const s = selectionOf(ref, label);
    if (s) os.show(s);
  };
  const duvarYap = (m: Measurement) => {
    const cv = document.createElement("canvas");
    cv.width = 1280;
    cv.height = 720;
    const c = cv.getContext("2d")!;
    c.fillStyle = "#0b1a12";
    c.fillRect(0, 0, 1280, 720);
    const yuksek = cubukYukseklikleri(m.spectrum, 520);
    const genis = 1280 / Math.max(1, yuksek.length);
    c.fillStyle = ZONES[zoneOf(m.peak)].color;
    yuksek.forEach((v, i) => {
      if (v > 0) c.fillRect(i * genis + genis * 0.15, 640 - v, genis * 0.7, v);
    });
    c.fillStyle = "#ffffff";
    c.font = "600 30px sans-serif";
    c.fillText(m.label.slice(0, 42), 40, 682);
    if (ozelDuvarYaz(cv.toDataURL("image/jpeg", 0.82))) {
      os.setSettings({ wallpaper: "ozel" });
      os.say(`“${m.label}” spektrumu duvar kağıdınız oldu.`);
    } else os.say("Duvar kağıdı kaydedilemedi; tarayıcı deposu dolu olabilir.");
  };

  const empty = (text: string, action: string, run: () => void) => (
    <div className="grid justify-items-start gap-3"><p className="max-w-[46ch]">{text}</p><button type="button" className="btn" onClick={run}>{action}</button></div>
  );

  return (
    <div className="flex min-h-full flex-col @xl:flex-row">
      <nav aria-label={KLASORLER_ETIKETI} className="flex shrink-0 gap-1 overflow-x-auto border-b border-line bg-wash p-2 @xl:w-44 @xl:flex-col @xl:border-b-0 @xl:border-r">
        {folders.map(([id, label, n]) => (
          <button key={id} type="button" aria-current={folder === id || undefined} onClick={() => setFolder(id)} className={`flex shrink-0 items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-[14px] font-semibold ${folder === id ? "bg-pane shadow-sm" : "hover:bg-wash"}`}>
            {label}<span className="text-[12px] tabular-nums text-soft">{n}</span>
          </button>
        ))}
      </nav>
      <div className="min-w-0 flex-1 p-4">
        {folder === "fav" &&
          (os.favorites.length ? (
            <ul className="grid gap-2 @2xl:grid-cols-2">
              {os.favorites.map((f) => (
                <li key={f.ref} className="flex items-center gap-1 rounded-lg border border-line">
                  <button type="button" onClick={() => openRef(f.ref, f.label)} className="flex min-w-0 flex-1 items-center gap-3 p-1.5 text-left hover:bg-wash">
                    <Thumb src={f.thumb} name={f.label} size={44} />
                    <span className="min-w-0"><span className="block truncate font-semibold">{f.label}</span><i className="block truncate text-[12px] text-soft">{f.latin}</i></span>
                  </button>
                  <button type="button" aria-label={`${f.label} favorilerden çıkar`} onClick={() => os.toggleFavorite(f)} className="mr-1 grid size-9 place-items-center rounded text-needle"><Icon name="star" fill /></button>
                </li>
              ))}
            </ul>
          ) : empty("Henüz favoriniz yok. Bir canlının sayfasındaki yıldıza basın.", "Yaşam Ağacı’nı aç", () => os.open("agac")))}

        {folder === "not" &&
          (noteRefs.length ? (
            <div className="grid gap-5">
              {noteRefs.map((ref) => {
                const list = os.notes.filter((n) => n.ref === ref);
                return (
                  <section key={ref}>
                    <button type="button" className="font-semibold hover:underline" onClick={() => openRef(ref, list[0].label)}>{list[0].label}</button>
                    <ul className="divide-y divide-line">{list.map((n) => <NoteItem key={n.id} n={n} />)}</ul>
                  </section>
                );
              })}
            </div>
          ) : empty("Henüz notunuz yok. Canlı sayfalarındaki “Notlarım” bölümünden yazdıklarınız burada toplanır.", "Arşivi aç", () => os.open("arsiv")))}

        {folder === "olcum" &&
          (os.measurements.length ? (
            <>
            <div className="mb-2 flex justify-end">
              <button type="button" className="btn btn-line" onClick={() => {
                const blob = new Blob([olcumCsv(os.measurements)], { type: "text/csv;charset=utf-8" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `tinios-olcumler-${new Date().toISOString().slice(0, 10)}.csv`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 4000);
              }}>{OLCUMLERI_INDIR_CSV_METNI}</button>
            </div>
            <ul className="divide-y divide-line">
              {os.measurements.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                  <svg viewBox="0 0 96 30" preserveAspectRatio="none" className="h-12 w-32 rounded bg-wash" aria-hidden="true">
                    {m.spectrum.map((v, i) => <rect key={i} x={(i * 96) / m.spectrum.length} y={30 - v * 28} width={0.8} height={v * 28} fill={ZONES[zoneOf(m.peak)].color} />)}
                  </svg>
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="truncate font-semibold">{m.label}</p>
                    <p className="text-[13px] tabular-nums"><b style={{ color: ZONES[zoneOf(m.peak)].color }}>{fmt(m.peak)}</b> · {fmt(m.low)} – {fmt(m.high)}</p>
                    <p className="text-[12px] text-soft">{SOURCE[m.source]} · {when(m.createdAt)}</p>
                  </div>
                  <button type="button" className="btn btn-line" onClick={() => playTone(m.peak, `olcum:${m.id}`, m.label)}>{TONU_CAL_METNI}</button>
                  <button type="button" className="btn btn-line" onClick={() => duvarYap(m)}>{DUVAR_YAP_METNI}</button>
                  {m.ref && <button type="button" className="btn btn-line" onClick={() => openRef(m.ref!, m.label)}>{AC_METNI}</button>}
                  <button type="button" aria-label={OLCUMU_SIL_ETIKETI} onClick={() => os.deleteMeasurement(m.id)} className="grid size-9 place-items-center rounded text-soft hover:bg-wash"><Icon name="close" size={16} /></button>
                </li>
              ))}
            </ul>
            </>
          ) : empty("Henüz ölçümünüz yok. Dinleme İstasyonu’nda ya da bir türün dünya kaydında ölçüm kaydedin.", "Dinleme İstasyonu’nu aç", () => os.open("istasyon")))}

        {folder === "ekli" &&
          (own.length ? (
            <ul className="grid gap-2">
              {own.map((o) => (
                <li key={o.id}><button type="button" onClick={() => os.show({ kind: "arsiv", slug: o.slug })} className="flex w-full items-center gap-3 rounded-lg border border-line p-1.5 text-left hover:bg-wash"><Thumb src={o.thumb} name={o.name} size={44} hz={o.peak} /><span className="min-w-0 flex-1 truncate font-semibold">{o.name}</span><span className="pr-2 text-[13px] tabular-nums text-soft">{short(o)}</span></button></li>
              ))}
            </ul>
          ) : empty("Kendi canlınızı ekleyin; frekans portresi ve ses modeli kendiliğinden oluşur.", "Canlı ekle", () => os.open("ekle")))}
        <p className="mt-6 text-[12px] text-soft">{KLASOR_NOTU}</p>
      </div>
    </div>
  );
}
