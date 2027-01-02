import { yerelAnahtar, yerelOku } from "./mode";

/**
 * Hafif olay günlüğü: son 7 gün özeti için dinleme, belgesel, ölçüm ve
 * yeni canlı olayları hesap kapsamında (dizi biçiminde) saklanır; böylece
 * yedek ve misafir→hesap taşıma mevcut yollarla çalışır. 35 günden eski
 * olaylar bir sonraki kayıtta budanır.
 */

export type OlayTur = "dinleme" | "belgesel" | "olcum" | "canli" | "karsilastirma";
export type Olay = { ts: number; tur: OlayTur; ref?: string };

const BAZ = "tinios-olaylar";
const GUN = 86_400_000;
const TURLAR: readonly OlayTur[] = ["dinleme", "belgesel", "olcum", "canli", "karsilastirma"];

function oku(): Olay[] {
  try {
    const v = JSON.parse(yerelOku(yerelAnahtar(BAZ)) ?? "[]") as unknown;
    if (!Array.isArray(v)) return [];
    return v.filter(
      (x): x is Olay =>
        !!x &&
        typeof x === "object" &&
        typeof (x as Olay).ts === "number" &&
        Number.isFinite((x as Olay).ts) &&
        TURLAR.includes((x as Olay).tur) &&
        ((x as Olay).ref === undefined || typeof (x as Olay).ref === "string"),
    );
  } catch {
    return [];
  }
}

/** Bir olayı günlüğe işler (35 günden eskileri budar, en çok 1000 kayıt tutar). */
export function olayKaydet(tur: OlayTur, ts: number = Date.now(), ref?: string): void {
  try {
    const esik = ts - 35 * GUN;
    const liste = oku().filter((o) => o.ts >= esik);
    liste.push(ref ? { ts, tur, ref } : { ts, tur });
    localStorage.setItem(yerelAnahtar(BAZ), JSON.stringify(liste.slice(-1000)));
  } catch {}
}

export type HaftalikOzet = Record<OlayTur, number> & { toplam: number };

/** Son 7 günün (şimdi dahil) tür başına olay sayımı. */
export function haftalikOzet(simdi: number = Date.now(), liste: readonly Olay[] = oku()): HaftalikOzet {
  const baslangic = simdi - 7 * GUN;
  const out: HaftalikOzet = { dinleme: 0, belgesel: 0, olcum: 0, canli: 0, karsilastirma: 0, toplam: 0 };
  for (const o of liste) {
    if (o.ts >= baslangic && o.ts <= simdi) {
      out[o.tur]++;
      out.toplam++;
    }
  }
  return out;
}

/** En son dinlenen canlıların slug'ları (yeniden dinlenen başa geçer, tekrarlar elenir). */
export function sonDinlemeSluglari(liste: readonly Olay[] = oku(), adet = 3): string[] {
  const gorulen = new Set<string>();
  const out: string[] = [];
  for (const o of [...liste].sort((a, b) => b.ts - a.ts)) {
    if (o.tur !== "dinleme" || !o.ref || gorulen.has(o.ref)) continue;
    gorulen.add(o.ref);
    out.push(o.ref);
    if (out.length >= adet) break;
  }
  return out;
}

/** Haftalık özet bildirimi metni (sıfırsa davetkâr bir cümle). */
export function haftalikBildirimMetni(ozet: HaftalikOzet, enCokAdi?: string, enCokBelgeselAdi?: string): string {
  if (ozet.toplam === 0) return "Bu hafta TınıOS sessizdi; bir canlı sesi açmaya ne dersiniz?";
  const parcalar: string[] = [];
  if (ozet.dinleme) parcalar.push(`${ozet.dinleme} dinleme`);
  if (ozet.belgesel) parcalar.push(`${ozet.belgesel} belgesel`);
  if (ozet.olcum) parcalar.push(`${ozet.olcum} ölçüm`);
  if (ozet.canli) parcalar.push(`${ozet.canli} yeni canlı`);
  if (ozet.karsilastirma) parcalar.push(`${ozet.karsilastirma} karşılaştırma`);
  const enCok = enCokAdi ? ` En çok dinlediğiniz: ${enCokAdi}.` : "";
  const enCokBelgesel = enCokBelgeselAdi ? ` En çok izlediğiniz belgesel: ${enCokBelgeselAdi}.` : "";
  return `Bu hafta ${parcalar.join(", ")} yaptınız.${enCok}${enCokBelgesel}`;
}

/** Son 7 günde en çok dinlenen canlı (eşitlikte son dinlenilen kazanır). */
export function haftaninEnCokDinleneni(simdi: number = Date.now(), liste: readonly Olay[] = oku()): { slug: string; adet: number } | null {
  const baslangic = simdi - 7 * GUN;
  const sayac = new Map<string, { adet: number; sonTs: number }>();
  for (const o of liste) {
    if (o.tur !== "dinleme" || !o.ref || o.ts < baslangic || o.ts > simdi) continue;
    const onceki = sayac.get(o.ref);
    sayac.set(o.ref, { adet: (onceki?.adet ?? 0) + 1, sonTs: Math.max(o.ts, onceki?.sonTs ?? 0) });
  }
  let enIyi: { slug: string; adet: number; sonTs: number } | null = null;
  for (const [slug, v] of sayac) {
    if (!enIyi || v.adet > enIyi.adet || (v.adet === enIyi.adet && v.sonTs > enIyi.sonTs)) {
      enIyi = { slug, adet: v.adet, sonTs: v.sonTs };
    }
  }
  return enIyi ? { slug: enIyi.slug, adet: enIyi.adet } : null;
}

/** Belirli türdeki tüm olayların sayısı (keşif yolu sayaçları için). */
export function olaySayisi(tur: OlayTur, liste: readonly Olay[] = oku()): number {
  return liste.filter((o) => o.tur === tur).length;
}

/** Son 7 günde en çok açılan belgesel (anahtar: "provider:id"). */
export function haftaninEnCokIzleneni(simdi: number = Date.now(), liste: readonly Olay[] = oku()): { anahtar: string; adet: number } | null {
  const baslangic = simdi - 7 * GUN;
  const sayac = new Map<string, { adet: number; sonTs: number }>();
  for (const o of liste) {
    if (o.tur !== "belgesel" || !o.ref || o.ts < baslangic || o.ts > simdi) continue;
    const onceki = sayac.get(o.ref);
    sayac.set(o.ref, { adet: (onceki?.adet ?? 0) + 1, sonTs: Math.max(o.ts, onceki?.sonTs ?? 0) });
  }
  let enIyi: { anahtar: string; adet: number; sonTs: number } | null = null;
  for (const [anahtar, v] of sayac) {
    if (!enIyi || v.adet > enIyi.adet || (v.adet === enIyi.adet && v.sonTs > enIyi.sonTs)) {
      enIyi = { anahtar, adet: v.adet, sonTs: v.sonTs };
    }
  }
  return enIyi ? { anahtar: enIyi.anahtar, adet: enIyi.adet } : null;
}

/** Yerel günün başlangıcı (gece yarısı). */
export function gununBaslangici(simdi: number = Date.now()): number {
  const d = new Date(simdi);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Bugün (yerel gün) yapılan dinleme olaylarının sayısı. */
export function bugunkuDinlemeSayisi(simdi: number = Date.now(), liste: readonly Olay[] = oku()): number {
  const baslangic = gununBaslangici(simdi);
  return liste.filter((o) => o.tur === "dinleme" && o.ts >= baslangic && o.ts <= simdi).length;
}
