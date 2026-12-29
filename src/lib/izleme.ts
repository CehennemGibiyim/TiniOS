import { yerelAnahtar, yerelOku } from "./mode";
import { olayKaydet } from "./olay";

/** Açılan belgesellerin kaydı: "provider:id" anahtarlarıyla hesap kapsamında tutulur. */

const BAZ = "tinios-izleme";

function oku(): string[] {
  try {
    const v = JSON.parse(yerelOku(yerelAnahtar(BAZ)) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

const anahtar = (provider: string, id: string) => `${provider}:${id}`;

/** Bir belgeseli açıldığını işaretler (aynı video tekrar eklenmez). */
export function izlemeKaydet(provider: string, id: string): void {
  try {
    const liste = oku();
    const k = anahtar(provider, id);
    // Yeniden açılırsa listenin sonuna taşı: "son izlediklerin" sırası için.
    const onceki = liste.indexOf(k);
    if (onceki >= 0) liste.splice(onceki, 1);
    liste.push(k);
    localStorage.setItem(yerelAnahtar(BAZ), JSON.stringify(liste.slice(-500)));
    olayKaydet("belgesel", Date.now(), k);
  } catch {}
}

export function izlendiMi(provider: string, id: string): boolean {
  return oku().includes(anahtar(provider, id));
}

/** Farklı açılan belgesel sayısı (keşif yolu görevi için). */
export function izlemeCesitSayisi(): number {
  return new Set(oku()).size;
}

/** Açılan belgesellerin anahtarları, eklenme sırasıyla (yeniden açılan sona gider). */
export function izlemeListesi(): string[] {
  return oku();
}

/* ---- İlerleme kaydı (yerli oynatıcıda kaldığın yerden devam için) ---- */

const ILERLEME_BAZ = "tinios-video-ilerleme";

type IlerlemeKayit = { k: string; sn: number; sure: number };

function ilerlemeHepsi(): IlerlemeKayit[] {
  try {
    const v = JSON.parse(yerelOku(yerelAnahtar(ILERLEME_BAZ)) ?? "[]") as unknown;
    if (!Array.isArray(v)) return [];
    return v.filter(
      (x): x is IlerlemeKayit =>
        !!x &&
        typeof x === "object" &&
        typeof (x as IlerlemeKayit).k === "string" &&
        typeof (x as IlerlemeKayit).sn === "number" &&
        Number.isFinite((x as IlerlemeKayit).sn) &&
        typeof (x as IlerlemeKayit).sure === "number" &&
        Number.isFinite((x as IlerlemeKayit).sure) &&
        (x as IlerlemeKayit).sure > 0,
    );
  } catch {
    return [];
  }
}

/**
 * Videodaki konumu saklar. Başına dönülmüşse (5 sn altı) ya da %95'i
 * tamamlanmışsa kayıt silinir: yarım kalanlar "kalınan yer" sayılır.
 */
export function ilerlemeKaydet(provider: string, id: string, sn: number, sure: number): void {
  if (!Number.isFinite(sn) || !Number.isFinite(sure) || sure <= 0) return;
  try {
    const k = anahtar(provider, id);
    const liste = ilerlemeHepsi().filter((r) => r.k !== k);
    if (sn >= 5 && sn / sure < 0.95) {
      liste.push({ k, sn: Math.floor(sn), sure: Math.floor(sure) });
    }
    localStorage.setItem(yerelAnahtar(ILERLEME_BAZ), JSON.stringify(liste.slice(-200)));
  } catch {}
}

export function ilerlemeOku(provider: string, id: string): { sn: number; sure: number; yuzde: number } | null {
  const k = anahtar(provider, id);
  const r = ilerlemeHepsi().find((x) => x.k === k);
  if (!r) return null;
  return { sn: r.sn, sure: r.sure, yuzde: Math.min(1, Math.max(0, r.sn / r.sure)) };
}
