/**
 * Yakın frekanslı canlılar: zirve frekansı logaritmik uzaklıkla en yakın
 * arşiv canlıları. Hedef canlı listenin kendisindense dışarıda bırakılır.
 */

export type Zirveli = { slug: string; peak: number };

export function yakinCanlilar<T extends Zirveli>(hedef: { slug?: string; peak: number }, liste: readonly T[], adet = 5): T[] {
  if (!Number.isFinite(hedef.peak) || hedef.peak <= 0) return [];
  const h = Math.log10(hedef.peak);
  return liste
    .filter((o) => o.slug !== hedef.slug && Number.isFinite(o.peak) && o.peak > 0)
    .map((o) => ({ o, d: Math.abs(Math.log10(o.peak) - h) }))
    .sort((a, b) => a.d - b.d || a.o.peak - b.o.peak)
    .slice(0, Math.max(0, adet))
    .map((x) => x.o);
}
