import { toPos } from "./freq";

/** Arşiv haritası: her canlının logaritmik frekans cetvelindeki yüzde konumu. */

export type HaritaNoktasi = { slug: string; yuzde: number };

export function haritaKonumlari(canlilar: readonly { slug: string; peak: number }[]): HaritaNoktasi[] {
  return canlilar
    .filter((o) => Number.isFinite(o.peak) && o.peak > 0)
    .map((o) => ({ slug: o.slug, yuzde: +(toPos(o.peak) * 100).toFixed(2) }))
    .sort((a, b) => a.yuzde - b.yuzde);
}
