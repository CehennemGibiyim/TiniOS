import { zoneOf, type Zone } from "./freq";

/**
 * Dinleme profili: sayaçların canlıların zirve frekanslarına göre bölge
 * dağılımı. Bilinmeyen slug'lar (silinmiş ek canlılar vb.) sessizce atlanır.
 */

export type DinlemeProfili = {
  /** Toplam dinleme adedi (bilinen canlılar için) */
  toplam: number;
  /** Dinlenen farklı canlı sayısı */
  cesit: number;
  /** Bölge başına dinleme adedi */
  bolgeler: Record<Zone, number>;
  /** En çok dinlenilen bölge; hiç dinleme yoksa null */
  baskin: Zone | null;
  /** En çok dinlenen canlı */
  enCok: { slug: string; adet: number } | null;
};

export function dinlemeProfili(
  sayaclar: Record<string, number>,
  canlilar: readonly { slug: string; peak: number }[],
): DinlemeProfili {
  const peakBySlug = new Map(canlilar.map((o) => [o.slug, o.peak]));
  const bolgeler: Record<Zone, number> = { infra: 0, ses: 0, ultra: 0 };
  let toplam = 0;
  let cesit = 0;
  let enCok: DinlemeProfili["enCok"] = null;
  for (const [slug, adet] of Object.entries(sayaclar)) {
    const peak = peakBySlug.get(slug);
    if (peak === undefined || !Number.isFinite(adet)) continue;
    const n = Math.floor(adet);
    if (n <= 0) continue;
    toplam += n;
    cesit++;
    bolgeler[zoneOf(peak)] += n;
    if (!enCok || n > enCok.adet) enCok = { slug, adet: n };
  }
  let baskin: Zone | null = null;
  if (toplam > 0) {
    baskin = (Object.keys(bolgeler) as Zone[]).reduce((a, z) => (bolgeler[z] > bolgeler[a] ? z : a), "infra" as Zone);
  }
  return { toplam, cesit, bolgeler, baskin, enCok };
}
