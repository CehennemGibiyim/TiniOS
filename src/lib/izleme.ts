import { yerelAnahtar, yerelOku } from "./mode";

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
    if (!liste.includes(k)) {
      liste.push(k);
      localStorage.setItem(yerelAnahtar(BAZ), JSON.stringify(liste.slice(-500)));
    }
  } catch {}
}

export function izlendiMi(provider: string, id: string): boolean {
  return oku().includes(anahtar(provider, id));
}

/** Farklı açılan belgesel sayısı (keşif yolu görevi için). */
export function izlemeCesitSayisi(): number {
  return new Set(oku()).size;
}
