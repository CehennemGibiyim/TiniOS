import type { Synth } from "./types";

/**
 * Hayvan Dili uygulaması için kural tabanlı ses yorumlama.
 *
 * Bu bir "çeviri" değildir: gerçek bir hayvan dili çözücü de değildir.
 * Mikrofondan alınan perde (baskın frekans) ve zarf (yükseklik) çerçeveleri
 * özetlenir; özet, bilinen çağrı kalıplarıyla (mırlama, havlama, miyav, ötüş…)
 * karşılaştırılır ve en olası yoruma ilişkin dürüst, bağlama duyarlı bir
 * açıklama üretilir. Kesin anlam ancak davranış + bağlam ile anlaşılır;
 * buradaki çıktılar veteriner tanısı ya da kesin çeviri yerine geçmez.
 */

export type Cerceve = { t: number; hz: number | null; rms: number };

export type Ozet = {
  sureSn: number;
  baskinHz: number | null;
  dusukHz: number | null;
  yuksekHz: number | null;
  aktifOran: number; // sesli çerçevelerin oranı (0..1)
  darbeSayisi: number; // zarfın eşik üstü kümeleri
  yon: "yükselen" | "alçalan" | "yaylı" | "düz";
  ortalamaRms: number;
};

const med = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

export function cerceveleriOzetle(frames: Cerceve[]): Ozet {
  const sesli = frames.filter((f) => f.hz !== null && f.rms > 0.02);
  const sureSn = frames.length ? frames[frames.length - 1].t - frames[0].t : 0;
  const hzler = sesli.map((f) => f.hz as number);
  const baskinHz = med(hzler);
  const dusukHz = hzler.length ? hzler[Math.floor(hzler.length * 0.1)] : null;
  const yuksekHz = hzler.length ? hzler[Math.floor(hzler.length * 0.9)] : null;

  // Darbe: rms eşiği üstünde art arda gelen kümeler (havlama, vuruş, cıvıltı)
  let darbeSayisi = 0;
  let icinde = false;
  for (const f of frames) {
    const ustte = f.rms > 0.08;
    if (ustte && !icinde) darbeSayisi++;
    icinde = ustte;
  }

  // Yön: ilk ve son üçte birin ortanca perdesi
  const n = sesli.length;
  let yon: Ozet["yon"] = "düz";
  if (n >= 6) {
    const ilk = med(sesli.slice(0, Math.floor(n / 3)).map((f) => f.hz as number)) ?? 0;
    const orta = med(sesli.slice(Math.floor(n / 3), Math.floor((2 * n) / 3)).map((f) => f.hz as number)) ?? 0;
    const son = med(sesli.slice(Math.floor((2 * n) / 3)).map((f) => f.hz as number)) ?? 0;
    if (orta > ilk * 1.18 && orta > son * 1.12) yon = "yaylı";
    else if (son > ilk * 1.25) yon = "yükselen";
    else if (son < ilk * 0.8) yon = "alçalan";
  }

  return {
    sureSn,
    baskinHz,
    dusukHz,
    yuksekHz,
    aktifOran: frames.length ? sesli.length / frames.length : 0,
    darbeSayisi,
    yon,
    ortalamaRms: frames.length ? frames.reduce((s, f) => s + f.rms, 0) / frames.length : 0,
  };
}

export type Yorum = { etiket: string; olasilik: number; aciklama: string; ipucu: string };

const Y = (etiket: string, olasilik: number, aciklama: string, ipucu: string): Yorum => ({ etiket, olasilik, aciklama, ipucu });

/** Özete göre olası çağrı yorumları (olasılıklar kalıp uygunluğudur, kesinlik değil). */
export function sesiYorumla(o: Ozet): Yorum[] {
  const out: Yorum[] = [];
  if (o.baskinHz === null || o.aktifOran < 0.08) {
    return [Y("Ses ayırt edilemedi", 15, "Kayıtta belirgin bir perde yakalanamadı. Mikrofon uzakta olabilir ya da ses çok yumuşaktır.", "Kaynağa yaklaşın, ortam gürültüsünü azaltın ve yeniden deneyin.")];
  }
  const f = o.baskinHz;
  if (f <= 130 && o.darbeSayisi >= 3 && o.aktifOran >= 0.35) {
    out.push(Y("Mırlama / ritmik uğultu", 72, "Düşük perdeli ve düzenli titreşim, kedilerde mırlamaya benzer. Mırlama rahatlama ve yakınlık işareti olabilir; ağrı ya da stres anında da görülebilir.", "Kedinin beden diline bakın: gevşekse keyif, kambur ve kaçış varsa rahatsızlık olabilir."));
  }
  if (o.darbeSayisi >= 3 && f >= 180 && f <= 2000 && o.sureSn <= 6) {
    out.push(Y("Havlama / kesikli çağrı", 74, "Kısa ve tekrarlayan patlamalar köpek havlamasına benzer. Perde ve aralık, uyarı mı oyun mu olduğunu kabaca ayırt eder.", "Havlamanın aralığına dikkat edin: sık ve tizse heyecan, seyrek ve derinse uyarı ağırlıklı olabilir."));
  } else if (o.darbeSayisi >= 4 && f > 2000) {
    out.push(Y("Ötüş / cıvıltı", 70, "Tiz ve hızlı tekrarlayan sesler kuş ötüşüne benzer.", "Kaynak kuş ise hızlı perde gezintisi ve tekrar aralıkları türe özeldir; Yaşam Ağacı'ndan aratın."));
  }
  if (o.yon === "yaylı" && f >= 300 && f <= 1000 && o.sureSn >= 0.35 && o.darbeSayisi <= 3) {
    out.push(Y("Miyavlama / uluma", 68, "Yükselip alçalan perdeli, tek nefeste süren çağrı kedide miyava, kurtta ulumaya benzer. Kedi miyavı genelde insana yöneliktir.", "Çağrı size dönük ve tekrarlıysa istek (mama, kapı, ilgi) olabilir; beden dilini birlikte okuyun."));
  }
  if (f >= 500 && f <= 1800 && (o.yon === "yükselen" || o.yon === "düz") && o.darbeSayisi <= 2 && o.sureSn >= 0.4) {
    out.push(Y("Sızlanma / ince çağrı", 58, "Uzun ve ince perdeli çağrı köpekte/yavruda sızlanmaya, kuşta ince ötüşe benzer.", "Açlık, yalnızlık ya da ağrı olabilir; tek başına tanı koymayın, genel durumu izleyin."));
  }
  if (f >= 60 && f <= 280 && o.aktifOran >= 0.55 && o.sureSn >= 0.9 && o.darbeSayisi <= 2) {
    out.push(Y("Hırlama / homurtu", 62, "Alçak perdeli ve sürekli ses, köpek ve kedide hırlamaya benzer; çoğunlukla sınır çizme ya da rahatsızlık bildirir.", "Hayvana bu sırada yaklaşmayın ya da elinizi uzatmayın; alanı ona bırakın."));
  }
  if (f > 1200 && o.aktifOran >= 0.25) {
    out.push(Y("Tiz ötüş / ciyaklama", 66, "Yüksek perdeli kısa sesler kuş cıvıltısı, hamster ciyaklaması ya da yarasa öncesi çağrılara benzer.", "Tekrar sıklığı ve perde gezintisi kaynağı ayırt etmeye yardımcı olur."));
  }
  if (!out.length) {
    out.push(Y("Belirgin kalıp yok", 30, `Perdesi yaklaşık ${Math.round(f)} Hz çevresinde, süre ${o.sureSn.toFixed(1)} sn, darbe ${o.darbeSayisi}. Bu ölçümler bilimde türün çağrı profiline bakmak için kullanılabilir.`, "Yaşam Ağacı'nda bu canlıyı aratıp gerçek kaydıyla karşılaştırın."));
  }
  return out.sort((a, b) => b.olasilik - a.olasilik);
}

/** İnsan sesinin ortanca perdesini hedef hayvanın bandına taşıyacak oran. */
export function ceviriOrani(kaynakHz: number | null, hedef: { peak: number; min: number; max: number }): number {
  if (!kaynakHz || kaynakHz <= 0) return 1;
  const ham = hedef.peak / kaynakHz;
  return Math.max(0.2, Math.min(8, ham));
}

/**
 * Alıştırma puanı: taklit edilen perdenin hedef perdeye yakınlığı (0..100).
 * Oktav hatası yarım puan kırar; iki oktav üstü/altı zayıf sayılır.
 */
export function taklitPuani(hedefHz: number, denenenHz: number | null): number {
  if (!denenenHz || denenenHz <= 0 || hedefHz <= 0) return 0;
  const oktav = Math.abs(Math.log2(denenenHz / hedefHz));
  if (oktav >= 2) return Math.max(0, Math.round(20 - oktav * 5));
  const puan = 100 - oktav * 55;
  return Math.max(0, Math.min(100, Math.round(puan)));
}

export type Hedef = {
  id: string;
  hayvan: string;
  cagri: string;
  slug: string;
  peak: number;
  min: number;
  max: number;
  aciklama: string;
};

export const HEDEFLER: Hedef[] = [
  {
    id: "kedi", hayvan: "Kedi", cagri: "Miyav", slug: "kedi", peak: 560, min: 350, max: 900,
    aciklama: "Kedi miyavı yükselip alçalan, yaklaşık 400–800 Hz'lik bir kayışla sürer ve çoğunlukla insana yöneliktir. Yetişkin kediler birbirleriyle nadiren miyavlar.",
  },
  {
    id: "kopek", hayvan: "Köpek", cagri: "Havlama", slug: "kopek", peak: 700, min: 300, max: 1800,
    aciklama: "Havlama kısa patlamalardır; perde köpeğin boyuna, aralığı durumuna göre değişir. İnsan dinleyiciler havlamadan uyarı/oyun/korku ayrımını şaşırtıcı doğrulukla yapar.",
  },
  {
    id: "at", hayvan: "At", cagri: "Kişneme", slug: "at", peak: 1000, min: 600, max: 1800,
    aciklama: "Kişneme, uzun ve titreşimli (amplitüd modülasyonlu) tiz bir çağrıdır; atlar ayrıldıkları arkadaşlarını kişnemeyle tanır.",
  },
  {
    id: "kus", hayvan: "Ötücü kuş", cagri: "Ötüş", slug: "bulbul", peak: 2500, min: 1200, max: 6000,
    aciklama: "Ötüş; kısa, hızlı perde gezintilerinden oluşur ve türler arasında belirgin biçimde farklılaşır.",
  },
  {
    id: "tavuk", hayvan: "Tavuk", cagri: "Gıdaklama", slug: "tavuk", peak: 900, min: 500, max: 2000,
    aciklama: "Gıdaklama kesikli ve alçalan perdeli olduğu için tiz değildir; yumurtlama sonrası çağrı sanılandan uzundur.",
  },
];

/** Hedefin hazır çağrı modeli (eğitim ve dinletme için sentez tarifi). */
export function cagriSentezi(id: string): Synth {
  switch (id) {
    case "kopek":
      return { dur: 2.2, shift: 1, ev: [0.1, 0.5, 1.1].map((t) => ({ t, d: 0.18, f: [720, 980, 520], h: [1, 0.6, 0.3], n: 0.3, a: 0.01, r: 0.07 })) };
    case "at":
      return { dur: 1.6, shift: 1, ev: [{ t: 0.1, d: 1.2, f: [800, 1250, 1050, 700], h: [1, 0.6, 0.3], n: 0.2, am: [24, 0.45], a: 0.12, r: 0.25 }] };
    case "kus":
      return { dur: 2.4, shift: 1, ev: [0.1, 0.7, 1.3, 1.8].map((t, i) => ({ t, d: 0.28, f: i % 2 ? [3000, 2200, 3400] : [2200, 3200, 2600], h: [1, 0.35], a: 0.015, r: 0.06 })) };
    case "tavuk":
      return { dur: 2.6, shift: 1, ev: [0.1, 0.55, 1.0, 1.5].map((t) => ({ t, d: 0.24, f: [1050, 820, 560], h: [1, 0.5, 0.2], n: 0.15, a: 0.02, r: 0.08 })) };
    default: // kedi miyavı
      return { dur: 1.5, shift: 1, ev: [{ t: 0.15, d: 0.95, f: [480, 740, 640, 430], h: [1, 0.45, 0.2], n: 0.06, a: 0.09, r: 0.22 }] };
  }
}
