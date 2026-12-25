import { fmt, ZONES, zoneOf } from "./freq";
import type { Organism } from "./types";

/**
 * Canlı dosyasını sesli anlatım için düz metne çevirir.
 * Metin, tarayıcının konuşma senteziyle (Web Speech) okunur; sekme kapalıyken
 * anlatım durur. Sentez yereldir, ses dışarı gitmez.
 */

function bolgeCumlesi(hz: number): string {
  const z = ZONES[zoneOf(hz)];
  return `Bu, ${z.label.toLocaleLowerCase("tr")} bölgesindedir; ${z.hint.toLocaleLowerCase("tr")}.`;
}

/** Arşiv canlısının sesli anlatım metni. */
export function canliAnlatimi(o: Organism): string {
  const ses = o.band
    ? `Sesi ${fmt(o.min)} ile ${fmt(o.max)} arasında değişir.`
    : `Zirve frekansı şudur: ${fmt(o.peak)}.`;
  const parcalar = [
    `${o.name}. Latince adı ${o.latin}.`,
    `${o.group} grubundandır. Yaşam alanı: ${o.habitat}.`,
    ses,
    bolgeCumlesi(o.peak),
    o.origin ? `Kökeni: ${o.origin}` : "",
    o.humanLevel > 0 && o.humanText ? `İnsan için değerlendirmesi: ${o.humanText}` : "",
  ];
  return parcalar.filter(Boolean).join(" ");
}

/** Dünya (iNaturalist) türünün sesli anlatım metni. */
export function dunyaAnlatimi(d: { ad: string; latin: string; hz?: number | null; durum?: string | null; gozlem?: number | null }): string {
  const parcalar = [
    `${d.ad}. Latince adı ${d.latin}.`,
    d.durum ? `Koruma durumu: ${d.durum}.` : "",
    d.gozlem != null ? `Bu türden ${d.gozlem} gözlem yapılmıştır.` : "",
    d.hz != null ? `Atlas ölçümüne göre zirve sesi şudur: ${fmt(d.hz)}.` : "",
    d.hz != null ? bolgeCumlesi(d.hz) : "",
  ];
  return parcalar.filter(Boolean).join(" ");
}
