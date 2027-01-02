"use client";
import { createContext, useContext } from "react";
import type { Account, DocTarget, Favorite, Measurement, Note, Organism, Selection, Stats } from "@/lib/types";

export type { Account };

export type AppId = "agac" | "canli" | "belgesel" | "arsiv" | "radyo" | "istasyon" | "dil" | "avci" | "arastirma" | "dosyalar" | "atlas" | "terminal" | "ekle" | "ayarlar" | "yontem";
export type Api = <T>(url: string, init?: RequestInit) => Promise<T>;
export type Wallpaper = "orman" | "okyanus" | "mikro" | "dalga" | "ozel";
export type Settings = { wallpaper: Wallpaper; boot: boolean; calm: boolean; tema: "acik" | "koyu"; hatirlatma: boolean; hazirBant: boolean; rozetSesOnay: boolean; rozetSesKisa: boolean; dokumHatirla: boolean; gunlukHedef: number };

export type Os = {
  account: Account;
  todaySlug: string;
  logout: () => Promise<void>;
  organisms: Organism[];
  notes: Note[];
  favorites: Favorite[];
  measurements: Measurement[];
  selection: Selection;
  docTarget: DocTarget;
  haritaOdak: { slug: string; n: number } | null;
  stats: Stats | null;
  statsError: string | null;
  loadStats: () => void;
  settings: Settings;
  setSettings: (s: Partial<Settings>) => void;
  api: Api;
  say: (message: string) => void;
  open: (app: AppId) => void;
  close: (app: AppId) => void;
  show: (sel: Selection, opts?: { sound?: boolean; stay?: boolean }) => void;
  openDocumentary: (target: DocTarget) => void;
  haritadaGoster: (slug: string) => void;
  haritaOdakTemizle: () => void;
  toggleFavorite: (f: Favorite) => void;
  addNote: (ref: string, label: string, body: string) => Promise<void>;
  deleteNote: (id: number) => void;
  saveMeasurement: (m: Omit<Measurement, "id" | "createdAt">) => Promise<void>;
  deleteMeasurement: (id: number) => void;
  addOrganism: (o: Organism) => void;
  removeOrganism: (o: Organism) => void;
  reboot: () => void;
  resetWindows: () => void;
  dizPencereler: () => void;
  screensaver: () => void;
};

export const OsContext = createContext<Os | null>(null);
export function useOs() {
  const v = useContext(OsContext);
  if (!v) throw new Error("OsContext yok");
  return v;
}

/** Arşiv kaydı ya da dünya türü için not/favori anahtarı */
export const refOf = (s: { slug?: string; id?: number | null; latin?: string }) => (s.slug ? `o:${s.slug}` : s.id ? `t:${s.id}` : `l:${s.latin}`);
export function selectionOf(ref: string, label?: string): Selection | null {
  const [kind, value] = [ref.slice(0, 1), ref.slice(2)];
  if (kind === "o") return { kind: "arsiv", slug: value };
  if (kind === "t") return { kind: "dunya", id: Number(value), label };
  if (kind === "l") return { kind: "dunya", latin: value, label };
  return null;
}
