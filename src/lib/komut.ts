/**
 * Sesli komut ayrıştırıcısı: konuşma tanıma metnini (örn. "Tini, mavi
 * balinayı aç") bir eyleme çevirir. Eşleştirme Türkçe duyarsız ve
 * noktasız yapılır; canlı adı ile uygulama adı çakışırsa uzun eşleşme kazanır
 * (örn. "atlas güvesi" canlısı, "Atlas" uygulamasından uzun eşleşir).
 */

export type Komut =
  | { tur: "canli"; slug: string; ad: string }
  | { tur: "uygulama"; id: string; ad: string }
  | { tur: "belgesel" }
  | { tur: "son-dinleme" }
  | { tur: "rastgele" }
  | { tur: "bugunun-canlisi" }
  | { tur: "haftalik-ozet" }
  | { tur: "durdur" }
  | { tur: "anlasilmadi" };

export type KomutCanli = { slug: string; name: string; latin: string };

const fold = (s: string) =>
  s
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .replaceAll("ş", "s")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const UYGULAMALAR: { id: string; ad: string; anahtarlar: string[] }[] = [
  { id: "istasyon", ad: "Dinleme İstasyonu", anahtarlar: ["istasyon"] },
  { id: "atlas", ad: "Atlas", anahtarlar: ["atlas"] },
  { id: "arsiv", ad: "Arşiv", anahtarlar: ["arsiv"] },
  { id: "radyo", ad: "Frekans Radyosu", anahtarlar: ["radyo"] },
  { id: "avci", ad: "Frekans Avcısı", anahtarlar: ["frekans avcisi", "avci"] },
  { id: "dil", ad: "Hayvan Dili", anahtarlar: ["hayvan dili", "hayvanlarin dili"] },
  { id: "agac", ad: "Yaşam Ağacı", anahtarlar: ["yasam agaci", "agac"] },
  { id: "terminal", ad: "Uçbirim", anahtarlar: ["terminal", "ucbirim"] },
  { id: "ayarlar", ad: "Ayarlar", anahtarlar: ["ayarlar"] },
  { id: "yontem", ad: "Yöntem", anahtarlar: ["yontem", "metot"] },
  { id: "dosyalar", ad: "Dosyalarım", anahtarlar: ["dosyalarim", "dosyalar"] },
  { id: "arastirma", ad: "Araştırma", anahtarlar: ["arastirma"] },
  { id: "ekle", ad: "Canlı Ekle", anahtarlar: ["canli ekle", "yeni canli"] },
];

export function komutAyrıştır(metin: string, canlilar: readonly KomutCanli[]): Komut {
  const t = fold(metin);
  if (!t) return { tur: "anlasilmadi" };
  if (t.includes("durdur") || t.split(" ").includes("sus")) return { tur: "durdur" };
  if (t.includes("belgesel")) return { tur: "belgesel" };
  if (t.includes("son dinledig")) return { tur: "son-dinleme" };
  if (t.includes("rastgele")) return { tur: "rastgele" };
  if (t.includes("bugunun canlisi")) return { tur: "bugunun-canlisi" };
  if (t.includes("haftalik ozet")) return { tur: "haftalik-ozet" };

  let enIyiCanli: { slug: string; ad: string; uzunluk: number } | null = null;
  for (const c of canlilar) {
    for (const aday of [c.name, c.latin]) {
      const f = fold(aday);
      if (f.length >= 3 && t.includes(f) && (!enIyiCanli || f.length > enIyiCanli.uzunluk)) {
        enIyiCanli = { slug: c.slug, ad: c.name, uzunluk: f.length };
      }
    }
  }
  let enIyiUyg: { id: string; ad: string; uzunluk: number } | null = null;
  for (const u of UYGULAMALAR) {
    for (const kw of u.anahtarlar) {
      if (t.includes(kw) && (!enIyiUyg || kw.length > enIyiUyg.uzunluk)) {
        enIyiUyg = { id: u.id, ad: u.ad, uzunluk: kw.length };
      }
    }
  }
  if (enIyiCanli && (!enIyiUyg || enIyiCanli.uzunluk >= enIyiUyg.uzunluk)) {
    return { tur: "canli", slug: enIyiCanli.slug, ad: enIyiCanli.ad };
  }
  if (enIyiUyg) return { tur: "uygulama", id: enIyiUyg.id, ad: enIyiUyg.ad };
  return { tur: "anlasilmadi" };
}
