/**
 * Spektrum eğrisi çizim yardımcısı: 96'lık logaritmik spektrum dizisini
 * SVG polyline noktalarına çevirir. Her eğri kendi zirvesine göre
 * normalize edilir; böylece ölçümün şekli yükseklikten bağımsız karşılaştırılır.
 */

export type SpektrumCizimi = { noktalar: string; zirveX: number };

export function spektrumNoktalari(veri: readonly number[], genislik: number, yukseklik: number): SpektrumCizimi {
  const temiz = veri.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const zirve = Math.max(0, ...temiz);
  if (zirve <= 0 || temiz.length === 0 || genislik <= 0 || yukseklik <= 0) {
    return { noktalar: "", zirveX: 0 };
  }
  const adim = temiz.length > 1 ? genislik / (temiz.length - 1) : 0;
  const noktalar = temiz
    .map((v, i) => `${(i * adim).toFixed(1)},${(yukseklik - (v / zirve) * yukseklik).toFixed(1)}`)
    .join(" ");
  const zirveIndeks = temiz.indexOf(zirve);
  return { noktalar, zirveX: +(zirveIndeks * adim).toFixed(1) };
}

/** Spektrum çubuklarının duvar kağıdı yüksekliği (kendi zirvesine göre, tam sayı). */
export function cubukYukseklikleri(veri: readonly number[], maksimum: number): number[] {
  const temiz = veri.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const zirve = Math.max(0, ...temiz);
  if (zirve <= 0 || !(maksimum > 0)) return temiz.map(() => 0);
  return temiz.map((v) => Math.round((v / zirve) * maksimum));
}
