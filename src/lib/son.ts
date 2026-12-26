/** Son kullanılan uygulamalar: Başlat menüsündeki hızlı erişim şeridi için cihazda tutulur. */

const KEY = "tinios-son-uygulamalar";
const SINIR = 6;

export function sonUygulamalar(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    if (!Array.isArray(v)) return [];
    const gorulen = new Set<string>();
    const out: string[] = [];
    for (const x of v) {
      if (typeof x === "string" && x && !gorulen.has(x)) {
        gorulen.add(x);
        out.push(x);
        if (out.length >= SINIR) break;
      }
    }
    return out;
  } catch {
    return [];
  }
}

/** Uygulamayı listenin başına alır (varsa eski yerinden kaldırır). */
export function sonUygulamaKaydet(id: string): void {
  try {
    const liste = sonUygulamalar().filter((x) => x !== id);
    liste.unshift(id);
    localStorage.setItem(KEY, JSON.stringify(liste.slice(0, SINIR)));
  } catch {}
}
