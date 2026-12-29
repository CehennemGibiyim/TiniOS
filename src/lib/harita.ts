import { toPos } from "./freq";

/** Arşiv haritası: her canlının logaritmik frekans cetvelindeki yüzde konumu. */

export type HaritaNoktasi = { slug: string; yuzde: number };

/** Zirve, seçili frekans aralığındaysa (ya da aralık yoksa) true. */
export function aralikIci(peak: number, aralik: readonly [number, number] | null): boolean {
  return !aralik || (peak >= aralik[0] && peak <= aralik[1]);
}

const sayiMetni = (n: number) => String(Math.round(n * 1000) / 1000);

/** Seçili aralığın paylaşılabilir adres değeri ("20-20000" gibi); geçersizse null. */
export function aralikMetni(aralik: readonly [number, number] | null): string | null {
  if (!aralik) return null;
  const [a, b] = aralik;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null;
  const [lo, hi] = a <= b ? [a, b] : [b, a];
  return `${sayiMetni(lo)}-${sayiMetni(hi)}`;
}

/** Adres değerinden aralığı çözer; bozuk değerde null döner. */
export function aralikAyristir(metin: string | null | undefined): [number, number] | null {
  if (!metin) return null;
  const m = /^(\d+(?:[.,]\d+)?)-(\d+(?:[.,]\d+)?)$/.exec(metin.trim());
  if (!m) return null;
  const a = Number(m[1].replace(",", "."));
  const b = Number(m[2].replace(",", "."));
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null;
  return a <= b ? [a, b] : [b, a];
}

export function haritaKonumlari(canlilar: readonly { slug: string; peak: number }[]): HaritaNoktasi[] {
  return canlilar
    .filter((o) => Number.isFinite(o.peak) && o.peak > 0)
    .map((o) => ({ slug: o.slug, yuzde: +(toPos(o.peak) * 100).toFixed(2) }))
    .sort((a, b) => a.yuzde - b.yuzde);
}
