import { ATLAS_OLCUM_BAZ } from "./atlas-yerel";
import { acilanRozetler, puanOku } from "./avci";
import { dinlemeSayaclari } from "./dinleme";
import { izlemeCesitSayisi } from "./izleme";
import { yerelAnahtar, yerelOku } from "./mode";
import { olaySayisi } from "./olay";
import { dinlemeProfili } from "./profil";

/**
 * Keşif yolu: uygulamadaki ilkleri sıralı görevlerle gösteren ilerleme.
 * Görevler olay dinleyerek değil, mevcut kayıtların sayımından türetilir —
 * zaten yapılmış şeyler geriye dönük de tamamlanmış sayılır.
 */

export type YolSnapshot = {
  dinlenenCesit: number;
  dinlemeToplam: number;
  favori: number;
  not: number;
  olcum: number;
  avciDogru: number;
  rozet: number;
  belgesel: number;
  atlas: number;
  karsilastirma: number;
  /** Dinlenilen farklı frekans bölgesi sayısı (0-3) */
  bolgeCesit: number;
};

export type Gorev = { id: string; ad: string; aciklama: string; kosul: (s: YolSnapshot) => boolean };

export const GOREVLER: Gorev[] = [
  { id: "ilk-dinam", ad: "İlk Dinleme", aciklama: "Bir canlıyı dinle", kosul: (s) => s.dinlemeToplam >= 1 },
  { id: "ilk-favori", ad: "İlk Yıldız", aciklama: "Bir canlıyı favorilere ekle", kosul: (s) => s.favori >= 1 },
  { id: "ilk-not", ad: "İlk Not", aciklama: "Bir canlıya not yaz", kosul: (s) => s.not >= 1 },
  { id: "ilk-olcum", ad: "İlk Ölçüm", aciklama: "Dinleme İstasyonu'nda ölçüm kaydet", kosul: (s) => s.olcum >= 1 },
  { id: "ilk-atlas", ad: "İlk Atlas Ölçümü", aciklama: "Frekans Atlası'na kendi ölçümünü ekle", kosul: (s) => s.atlas >= 1 },
  { id: "ilk-karsilastirma", ad: "İlk Karşılaştırma", aciklama: "İstasyon'da ölçümünü kayıtlı bir ölçümle karşılaştır", kosul: (s) => s.karsilastirma >= 1 },
  { id: "kesif-5", ad: "Beş Farklı Ses", aciklama: "5 farklı canlı dinle", kosul: (s) => s.dinlenenCesit >= 5 },
  { id: "uc-bolge", ad: "Üç Bölgeyi de Duy", aciklama: "İnfrases, duyulabilir ve ultrases bölgelerinden birer canlı dinle", kosul: (s) => s.bolgeCesit >= 3 },
  { id: "ilk-belgesel", ad: "İlk Gösterim", aciklama: "Bir belgesel aç", kosul: (s) => s.belgesel >= 1 },
  { id: "avci-ilk", ad: "Avcı'nın İlk İsabeti", aciklama: "Frekans Avcısı'nda bir doğru tahmin yap", kosul: (s) => s.avciDogru >= 1 },
  { id: "rozet", ad: "Rozet Avcısı", aciklama: "Frekans Avcısı'nda bir rozet kazan", kosul: (s) => s.rozet >= 1 },
  { id: "kesif-15", ad: "Derin Keşif", aciklama: "15 farklı canlı dinle", kosul: (s) => s.dinlenenCesit >= 15 },
  { id: "belgesel-5", ad: "Belgesel Meraklısı", aciklama: "5 farklı belgesel aç", kosul: (s) => s.belgesel >= 5 },
];

function atlasSayisi(): number {
  try {
    const v = JSON.parse(yerelOku(yerelAnahtar(ATLAS_OLCUM_BAZ)) ?? "[]") as unknown;
    return Array.isArray(v) ? v.length : 0;
  } catch {
    return 0;
  }
}

/** Kayıt sayımlarından anlık görünümü kurar. */
export function yolSnapshot(sayimlar: { favori: number; not: number; olcum: number; canlilar?: readonly { slug: string; peak: number }[] }): YolSnapshot {
  const sayaclar = dinlemeSayaclari();
  const degerler = Object.values(sayaclar);
  const puan = puanOku();
  const profil = dinlemeProfili(sayaclar, sayimlar.canlilar ?? []);
  return {
    dinlenenCesit: degerler.length,
    dinlemeToplam: degerler.reduce((a, b) => a + b, 0),
    favori: sayimlar.favori,
    not: sayimlar.not,
    olcum: sayimlar.olcum,
    avciDogru: puan.dogru,
    rozet: acilanRozetler(puan).length,
    belgesel: izlemeCesitSayisi(),
    atlas: atlasSayisi(),
    karsilastirma: olaySayisi("karsilastirma"),
    bolgeCesit: (["infra", "ses", "ultra"] as const).filter((z) => profil.bolgeler[z] > 0).length,
  };
}

export function gorevDurumu(s: YolSnapshot): { gorev: Gorev; tamam: boolean }[] {
  return GOREVLER.map((gorev) => ({ gorev, tamam: gorev.kosul(s) }));
}

/** Sıradaki tamamlanmamış görev; hepsi bittiğinde null. */
export function sonrakiGorev(s: YolSnapshot): Gorev | null {
  return GOREVLER.find((g) => !g.kosul(s)) ?? null;
}
