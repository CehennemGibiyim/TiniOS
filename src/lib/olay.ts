import { yerelAnahtar, yerelOku } from "./mode";

/**
 * Hafif olay günlüğü: son 7 gün özeti için dinleme, belgesel, ölçüm ve
 * yeni canlı olayları hesap kapsamında (dizi biçiminde) saklanır; böylece
 * yedek ve misafir→hesap taşıma mevcut yollarla çalışır. 35 günden eski
 * olaylar bir sonraki kayıtta budanır.
 */

export type OlayTur = "dinleme" | "belgesel" | "olcum" | "canli";
export type Olay = { ts: number; tur: OlayTur };

const BAZ = "tinios-olaylar";
const GUN = 86_400_000;
const TURLAR: readonly OlayTur[] = ["dinleme", "belgesel", "olcum", "canli"];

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
        TURLAR.includes((x as Olay).tur),
    );
  } catch {
    return [];
  }
}

/** Bir olayı günlüğe işler (35 günden eskileri budar, en çok 1000 kayıt tutar). */
export function olayKaydet(tur: OlayTur, ts: number = Date.now()): void {
  try {
    const esik = ts - 35 * GUN;
    const liste = oku().filter((o) => o.ts >= esik);
    liste.push({ ts, tur });
    localStorage.setItem(yerelAnahtar(BAZ), JSON.stringify(liste.slice(-1000)));
  } catch {}
}

export type HaftalikOzet = Record<OlayTur, number> & { toplam: number };

/** Son 7 günün (şimdi dahil) tür başına olay sayımı. */
export function haftalikOzet(simdi: number = Date.now(), liste: readonly Olay[] = oku()): HaftalikOzet {
  const baslangic = simdi - 7 * GUN;
  const out: HaftalikOzet = { dinleme: 0, belgesel: 0, olcum: 0, canli: 0, toplam: 0 };
  for (const o of liste) {
    if (o.ts >= baslangic && o.ts <= simdi) {
      out[o.tur]++;
      out.toplam++;
    }
  }
  return out;
}
