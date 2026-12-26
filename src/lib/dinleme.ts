import { olayKaydet } from "./olay";

/**
 * Dinleme sayaçları: hangi canlı kaç kez dinlendi bilgisi bu cihazda tutulur.
 * Kayıt, arşiv çalmalarında (playOrganism) tutulur; oyun ve düello çalmaları
 * bilinçli olarak sayılmaz. Anahtar canlı slug'ıdır.
 */

export const DINLEME_KEY = "tinios-dinleme";
const KEY = DINLEME_KEY;
type Sayac = Record<string, number>;

function oku(): Sayac {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as unknown;
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Sayac = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (typeof val === "number" && Number.isFinite(val) && val > 0) out[k] = Math.floor(val);
    }
    return out;
  } catch {
    return {};
  }
}

function yaz(m: Sayac): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(m));
  } catch {}
}

/** Bir dinlemeyi sayaca işler ve yeni toplamı döner. */
export function dinlemeKaydet(slug: string): number {
  const m = oku();
  m[slug] = (m[slug] ?? 0) + 1;
  yaz(m);
  olayKaydet("dinleme", Date.now(), slug);
  return m[slug];
}

export function dinlemeSayisi(slug: string): number {
  return oku()[slug] ?? 0;
}

/** Tüm sayaçların kopyası (Arşiv sıralaması için). */
export function dinlemeSayaclari(): Sayac {
  return oku();
}
