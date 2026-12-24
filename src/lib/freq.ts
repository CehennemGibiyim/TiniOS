import type { Organism, Signal, SoundKind } from "./types";
import { audibleShift } from "./synth";

export const F_MIN = 7;
export const F_MAX = 1_300_000;
const L0 = Math.log10(F_MIN);
const L1 = Math.log10(F_MAX);
/** Hz → 0..1 logaritmik konum */
export const toPos = (hz: number) => (Math.log10(Math.min(F_MAX, Math.max(F_MIN, hz))) - L0) / (L1 - L0);
export const toHz = (p: number) => 10 ** (L0 + Math.min(1, Math.max(0, p)) * (L1 - L0));

const nf = (d: number) => new Intl.NumberFormat("tr-TR", { maximumFractionDigits: d });
export const count = (n: number) => nf(0).format(n);
export function hzParts(hz: number): [string, string] {
  if (hz >= 1_000_000) return [nf(2).format(hz / 1_000_000), "MHz"];
  if (hz >= 10000) return [nf(1).format(hz / 1000), "kHz"];
  return [nf(hz < 100 ? 1 : 0).format(hz), "Hz"];
}
export const fmt = (hz: number) => hzParts(hz).join(" ");
export const fmtRange = (o: { min: number; max: number }) => {
  if (o.min === o.max) return fmt(o.min);
  const [a, ua] = hzParts(o.min);
  const [b, ub] = hzParts(o.max);
  return ua === ub ? `${a}–${b} ${ub}` : `${a} ${ua} – ${b} ${ub}`;
};
/** Listelerde gösterilen kısa değer */
export const short = (o: Organism) => (o.band ? fmtRange(o) : fmt(o.peak));

export type Zone = "infra" | "ses" | "ultra";
export const zoneOf = (hz: number): Zone => (hz < 20 ? "infra" : hz <= 20000 ? "ses" : "ultra");
export const ZONES: Record<Zone, { label: string; color: string; tint: string; light: string; hint: string }> = {
  infra: { label: "İnfrases", color: "#5b3fa8", tint: "#ebe6f7", light: "#c0aef5", hint: "İnsan kulağının altında" },
  ses: { label: "Duyulabilir", color: "#0c6b48", tint: "#e0efe6", light: "#86dcb0", hint: "İnsan kulağının duyduğu aralıkta" },
  ultra: { label: "Ultrases", color: "#a34e00", tint: "#faeadb", light: "#f6b36b", hint: "İnsan kulağının üstünde" },
};

export const SIGNALS: Record<Signal, string> = {
  ses: "Baskın frekans",
  ultrases: "Ultrases frekansı",
  "titreşim": "Titreşim frekansı",
  hareket: "Hareket hızı, ses değil",
  "algı": "Algıladığı frekans, kendisi yaymaz",
};

/** Harf genişliği dalga boyunu izler: pes sesler geniş, tizler dar yazılır. */
export const stretch = (hz: number) => `${Math.round(125 - toPos(hz) * 62)}%`;

export const LEVELS = ["Kanıt yok", "Ön bulgu", "Orta kanıt", "Güçlü kanıt"];

export const RANKS: Record<string, string> = {
  stateofmatter: "Yaşam", kingdom: "Âlem", phylum: "Şube", subphylum: "Alt şube", superclass: "Üst sınıf", class: "Sınıf", subclass: "Alt sınıf", infraclass: "Sınıf altı", superorder: "Üst takım", order: "Takım", suborder: "Alt takım", infraorder: "Takım altı", parvorder: "Takım altı", superfamily: "Üst familya", epifamily: "Üst familya", family: "Familya", subfamily: "Alt familya", tribe: "Oymak", subtribe: "Alt oymak", genus: "Cins", subgenus: "Alt cins", section: "Seksiyon", complex: "Tür kompleksi", species: "Tür", hybrid: "Melez", subspecies: "Alt tür", variety: "Varyete", form: "Form",
};

const factor = (k: number) => (k >= 1 ? `${nf(1).format(k)} kat yükseltildi` : `${nf(1).format(1 / k)} kat düşürüldü`);

/** Seçili sesin gerçek frekansa göre nasıl değiştirildiğini açıklar. */
export function heardNote(o: Organism, kind: SoundKind): string {
  if (kind === "ton") {
    const k = audibleShift(o.peak, 20, 16000);
    return k === 1 ? `${fmt(o.peak)} saf ton, gerçek frekansında.${o.peak < 100 ? " Küçük hoparlörler bu kadar pesi veremeyebilir; kulaklık kullanın." : ""}` : `${fmt(o.peak)} insan kulağına sığmaz. Ton ${factor(k)}: ${fmt(o.peak * k)} duyuyorsunuz.`;
  }
  if (kind === "kayit" && o.recording) return `Gerçek kayıt. ${o.recording.note}`;
  const k = o.synth.shift;
  return `Bilgisayar modeli, kayıt değil. ${k === 1 ? "Frekans olduğu gibi." : `Duyulabilsin diye perde ${factor(k)}.`}${o.synth.note ? ` ${o.synth.note}` : ""}`;
}
