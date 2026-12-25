import { zoneOf, type Zone } from "./freq";
import type { Organism } from "./types";

/**
 * Frekans Avcısı oyununun kuralları.
 *
 * İki kip: "tani" — sesi dinleyip hangi canlı olduğunu görseller arasından bil;
 * "bant" — sesin hangi bölgede olduğunu bil (infrases / duyulabilir / ultrases).
 * Soru, kaydı ve görseli olan canlılardan üretilir; puan bu cihazda saklanır.
 */

export type AvciModu = "tani" | "bant" | "duello";

export type Soru = {
  dogru: Organism;
  /** "tani" kipindeki dört seçenek (doğru cevap karıştırılmış halde) */
  siklar: Organism[];
  bant: Zone;
};

/** Karıştırılmış soru üretir; uygun canlı yoksa null döner. */
export function soruUret(liste: readonly Organism[], rng: () => number = Math.random): Soru | null {
  const havuz = liste.filter((o) => o.recording && (o.thumb || o.image));
  if (havuz.length < 4) return null;
  const dogru = havuz[Math.floor(rng() * havuz.length)];
  const digerleri = havuz.filter((o) => o.id !== dogru.id);
  const siklar: Organism[] = [dogru];
  while (siklar.length < 4 && digerleri.length) {
    const aday = digerleri[Math.floor(rng() * digerleri.length)];
    if (!siklar.includes(aday)) siklar.push(aday);
  }
  for (let i = siklar.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [siklar[i], siklar[j]] = [siklar[j], siklar[i]];
  }
  return { dogru, siklar, bant: zoneOf(dogru.peak) };
}

export type AvciPuan = { dogru: number; yanlis: number; seri: number; enIyi: number };

export const AVCI_PUAN_KEY = "tinios-avci-puan";
export const SIFIR_PUAN: AvciPuan = { dogru: 0, yanlis: 0, seri: 0, enIyi: 0 };

function sayi(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
}


export type DuelloSoru = { a: Organism; b: Organism; dahaPesId: number };

/**
 * Düello sorusu: iki farklı canlı, zirveleri birbirinden yeterince uzak
 * (en az %25 fark) seçilir ki kulak rahat ayırt etsin.
 */
export function duelloUret(liste: readonly Organism[], rng: () => number = Math.random): DuelloSoru | null {
  const havuz = liste.filter((o) => o.recording && (o.thumb || o.image));
  if (havuz.length < 2) return null;
  for (let deneme = 0; deneme < 60; deneme++) {
    const a = havuz[Math.floor(rng() * havuz.length)];
    const b = havuz[Math.floor(rng() * havuz.length)];
    if (a.id === b.id) continue;
    const buyuk = Math.max(a.peak, b.peak);
    const kucuk = Math.min(a.peak, b.peak);
    if (kucuk > 0 && buyuk / kucuk >= 1.25) {
      return { a, b, dahaPesId: a.peak < b.peak ? a.id : b.id };
    }
  }
  return null;
}

export function puanOku(): AvciPuan {
  try {
    const v = JSON.parse(localStorage.getItem(AVCI_PUAN_KEY) ?? "null") as Partial<AvciPuan> | null;
    if (!v || typeof v !== "object") return { ...SIFIR_PUAN };
    return { dogru: sayi(v.dogru), yanlis: sayi(v.yanlis), seri: sayi(v.seri), enIyi: sayi(v.enIyi) };
  } catch {
    return { ...SIFIR_PUAN };
  }
}

export function puanYaz(p: AvciPuan): void {
  try {
    localStorage.setItem(AVCI_PUAN_KEY, JSON.stringify(p));
  } catch {}
}

/** Tek cevabın puana etkisini saf biçimde uygular. */
export function puanGuncelle(p: AvciPuan, dogruMu: boolean): AvciPuan {
  if (dogruMu) {
    const seri = p.seri + 1;
    return { dogru: p.dogru + 1, yanlis: p.yanlis, seri, enIyi: Math.max(p.enIyi, seri) };
  }
  return { dogru: p.dogru, yanlis: p.yanlis + 1, seri: 0, enIyi: p.enIyi };
}

export type Rozet = { id: string; ad: string; aciklama: string };

/** Rozet tanımları: koşul puandan türetilir, ayrıca saklanmaz. */
export const ROZETLER: (Rozet & { kosul: (p: AvciPuan) => boolean })[] = [
  { id: "ilk-dogru", ad: "İlk İsabet", aciklama: "İlk doğru tahmin", kosul: (p) => p.dogru >= 1 },
  { id: "seri-3", ad: "Serinin Başı", aciklama: "3 doğru üst üste", kosul: (p) => p.enIyi >= 3 },
  { id: "seri-5", ad: "Keskin Kulak", aciklama: "5 doğru üst üste", kosul: (p) => p.enIyi >= 5 },
  { id: "dogru-10", ad: "Avcı Adayı", aciklama: "10 doğru tahmin", kosul: (p) => p.dogru >= 10 },
  { id: "dogru-25", ad: "Frekans Ustası", aciklama: "25 doğru tahmin", kosul: (p) => p.dogru >= 25 },
  { id: "temiz-5", ad: "Temiz Seri", aciklama: "Yanlış yapmadan 5 doğru", kosul: (p) => p.yanlis === 0 && p.dogru >= 5 },
];

/** Puanla kazanılmış rozetler (sıra ROZETLER tanımındaki gibi). */
export function acilanRozetler(p: AvciPuan): Rozet[] {
  return ROZETLER.filter((r) => r.kosul(p)).map(({ id, ad, aciklama }) => ({ id, ad, aciklama }));
}
