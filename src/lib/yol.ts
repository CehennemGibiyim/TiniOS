import { acilanRozetler, puanOku } from "./avci";
import { dinlemeSayaclari } from "./dinleme";
import { izlemeCesitSayisi } from "./izleme";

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
};

export type Gorev = { id: string; ad: string; aciklama: string; kosul: (s: YolSnapshot) => boolean };

export const GOREVLER: Gorev[] = [
  { id: "ilk-dinam", ad: "İlk Dinleme", aciklama: "Bir canlıyı dinle", kosul: (s) => s.dinlemeToplam >= 1 },
  { id: "ilk-favori", ad: "İlk Yıldız", aciklama: "Bir canlıyı favorilere ekle", kosul: (s) => s.favori >= 1 },
  { id: "ilk-not", ad: "İlk Not", aciklama: "Bir canlıya not yaz", kosul: (s) => s.not >= 1 },
  { id: "ilk-olcum", ad: "İlk Ölçüm", aciklama: "Dinleme İstasyonu'nda ölçüm kaydet", kosul: (s) => s.olcum >= 1 },
  { id: "kesif-5", ad: "Beş Farklı Ses", aciklama: "5 farklı canlı dinle", kosul: (s) => s.dinlenenCesit >= 5 },
  { id: "ilk-belgesel", ad: "İlk Gösterim", aciklama: "Bir belgesel aç", kosul: (s) => s.belgesel >= 1 },
  { id: "avci-ilk", ad: "Avcı'nın İlk İsabeti", aciklama: "Frekans Avcısı'nda bir doğru tahmin yap", kosul: (s) => s.avciDogru >= 1 },
  { id: "rozet", ad: "Rozet Avcısı", aciklama: "Frekans Avcısı'nda bir rozet kazan", kosul: (s) => s.rozet >= 1 },
  { id: "kesif-15", ad: "Derin Keşif", aciklama: "15 farklı canlı dinle", kosul: (s) => s.dinlenenCesit >= 15 },
  { id: "belgesel-5", ad: "Belgesel Meraklısı", aciklama: "5 farklı belgesel aç", kosul: (s) => s.belgesel >= 5 },
];

/** Kayıt sayımlarından anlık görünümü kurar. */
export function yolSnapshot(sayimlar: { favori: number; not: number; olcum: number }): YolSnapshot {
  const sayaclar = dinlemeSayaclari();
  const degerler = Object.values(sayaclar);
  const puan = puanOku();
  return {
    dinlenenCesit: degerler.length,
    dinlemeToplam: degerler.reduce((a, b) => a + b, 0),
    favori: sayimlar.favori,
    not: sayimlar.not,
    olcum: sayimlar.olcum,
    avciDogru: puan.dogru,
    rozet: acilanRozetler(puan).length,
    belgesel: izlemeCesitSayisi(),
  };
}

export function gorevDurumu(s: YolSnapshot): { gorev: Gorev; tamam: boolean }[] {
  return GOREVLER.map((gorev) => ({ gorev, tamam: gorev.kosul(s) }));
}

/** Sıradaki tamamlanmamış görev; hepsi bittiğinde null. */
export function sonrakiGorev(s: YolSnapshot): Gorev | null {
  return GOREVLER.find((g) => !g.kosul(s)) ?? null;
}
