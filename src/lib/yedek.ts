import { AVCI_PUAN_KEY } from "./avci";
import { DINLEME_KEY } from "./dinleme";
import { DOKUM_ACIK_KEY, TEMA_ACIK_ETIKETI, TEMA_KOYU_ETIKETI, YEREL_VERI_BAZLARI, yerelAnahtar, yerelKapsam, yerelOku } from "./mode";

/**
 * Yerel verinin yedeğini alma / geri yükleme.
 *
 * Statik sürümde notlar, favoriler, ölçümler, eklenen canlılar/videolar ve
 * Atlas ölçümleri yalnızca bu tarayıcıda, hesap kapsamında saklanır.
 * Tarayıcı verisi temizlenirse her şey gider; bu yüzden indirilebilir bir
 * yedek dosyası sunulur. Yedeğe yalnızca veri anahtarları girer — hesap
 * kaydı ve şifre özetleri asla dışa aktarılmaz.
 */

export type Yedek = {
  uygulama: "tinios";
  surum: 1;
  disariAktarildi: string;
  kapsam: string;
  veriler: Record<string, unknown>;
};

export type YukleSonuc = { ok: true; sayi: number } | { ok: false; error: string };

export type YedekOzeti = {
  disariAktarildi: string | null;
  kapsam: string | null;
  bolumSayisi: number;
  listeKayitSayisi: number;
  bolumler: { anahtar: string; kayit: number }[];
  ayarVar: boolean;
  ayarAlanSayisi: number;
  ayarAlanlari: string[];
  ayarDegerleri: Record<string, unknown>;
  hazirBant: boolean | null;
  sesliOnay: boolean | null;
  sesliKisa: boolean | null;
  dokumHatirla: boolean | null;
  dokumAcik: boolean | null;
  ekNesneler: string[];
};

export type YedekOnizleme = { ok: true; ozet: YedekOzeti } | { ok: false; error: string };

const AYAR_KEY = "tinios-ayar";

/** Liste değil nesne saklayan, cihaz düzeyindeki anahtarlar (hesap kapsamı dışında). */
const NESNE_ANAHTARLAR = [DINLEME_KEY, AVCI_PUAN_KEY] as const;

const nesneMi = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Bulunduğunuz hesabın kapsamındaki tüm kişisel veriyi yedek nesnesine toplar. */
export function yedekTopla(): Yedek {
  const veriler: Record<string, unknown> = {};
  for (const baz of YEREL_VERI_BAZLARI) {
    const raw = yerelOku(yerelAnahtar(baz));
    if (raw !== null) {
      try {
        veriler[baz] = JSON.parse(raw) as unknown;
      } catch {}
    }
  }
  try {
    const ayar = localStorage.getItem(AYAR_KEY);
    if (ayar) veriler[AYAR_KEY] = JSON.parse(ayar) as unknown;
  } catch {}
  for (const anahtar of NESNE_ANAHTARLAR) {
    try {
      const ham = localStorage.getItem(anahtar);
      if (ham !== null) {
        const v = JSON.parse(ham) as unknown;
        if (nesneMi(v)) veriler[anahtar] = v;
      }
    } catch {}
  }
  try {
    const dokum = localStorage.getItem(DOKUM_ACIK_KEY);
    if (dokum === "1" || dokum === "0") veriler[DOKUM_ACIK_KEY] = dokum;
  } catch {}
  return {
    uygulama: "tinios",
    surum: 1,
    disariAktarildi: new Date().toISOString(),
    kapsam: yerelKapsam(),
    veriler,
  };
}

/** İndirme öncesi gösterilecek kısa yedek özetini hesaplar. */
export function yedekOzeti(y: Yedek): YedekOzeti {
  const veriler = y.veriler ?? {};
  let listeKayitSayisi = 0;
  for (const v of Object.values(veriler)) {
    if (Array.isArray(v)) listeKayitSayisi += v.length;
  }
  const ayar = veriler[AYAR_KEY];
  const hazirBant = nesneMi(ayar) ? ayar.hazirBant : undefined;
  const sesliOnay = nesneMi(ayar) ? ayar.rozetSesOnay : undefined;
  const sesliKisa = nesneMi(ayar) ? ayar.rozetSesKisa : undefined;
  const dokumHatirla = nesneMi(ayar) ? ayar.dokumHatirla : undefined;
  return {
    disariAktarildi: typeof y.disariAktarildi === "string" && y.disariAktarildi ? y.disariAktarildi : null,
    kapsam: typeof y.kapsam === "string" && y.kapsam ? y.kapsam : null,
    bolumSayisi: Object.keys(veriler).length,
    listeKayitSayisi,
    bolumler: YEREL_VERI_BAZLARI.filter((baz) => Array.isArray(veriler[baz])).map((baz) => ({ anahtar: baz, kayit: (veriler[baz] as unknown[]).length })),
    ayarVar: nesneMi(ayar),
    ayarAlanSayisi: nesneMi(ayar) ? Object.keys(ayar).length : 0,
    ayarAlanlari: nesneMi(ayar) ? Object.keys(ayar) : [],
    ayarDegerleri: nesneMi(ayar) ? Object.entries(ayar).reduce<Record<string, unknown>>((acc, [k, v]) => {
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") acc[k] = v;
      return acc;
    }, {}) : {},
    hazirBant: typeof hazirBant === "boolean" ? hazirBant : null,
    sesliOnay: typeof sesliOnay === "boolean" ? sesliOnay : null,
    sesliKisa: typeof sesliKisa === "boolean" ? sesliKisa : null,
    dokumHatirla: typeof dokumHatirla === "boolean" ? dokumHatirla : null,
    dokumAcik: veriler[DOKUM_ACIK_KEY] === "1" ? true : veriler[DOKUM_ACIK_KEY] === "0" ? false : null,
    ekNesneler: NESNE_ANAHTARLAR.filter((anahtar) => nesneMi(veriler[anahtar])),
  };
}

/** Yedek biçimini doğrular; yazmaz. Önizleme ve yükleme aynı denetimi kullanır. */
function yedekDogrula(data: unknown): { ok: true; yedek: Yedek } | { ok: false; error: string } {
  if (!data || typeof data !== "object") return { ok: false, error: "Yedek dosyası okunamadı." };
  const d = data as Partial<Yedek>;
  if (d.uygulama !== "tinios" || !d.veriler || typeof d.veriler !== "object" || Array.isArray(d.veriler)) {
    return { ok: false, error: "Bu dosya bir TınıOS yedeği değil." };
  }
  for (const baz of YEREL_VERI_BAZLARI) {
    const v = d.veriler[baz];
    if (v !== undefined && !Array.isArray(v)) return { ok: false, error: "Yedek dosyası bozuk görünüyor (liste bekleniyordu)." };
  }
  for (const anahtar of NESNE_ANAHTARLAR) {
    const v = d.veriler[anahtar];
    if (v !== undefined && !nesneMi(v)) return { ok: false, error: "Yedek dosyası bozuk görünüyor (nesne bekleniyordu)." };
  }
  const ayar = d.veriler[AYAR_KEY];
  if (ayar !== undefined && (typeof ayar !== "object" || ayar === null || Array.isArray(ayar))) {
    return { ok: false, error: "Yedek dosyası bozuk görünüyor (ayarlar nesne bekleniyordu)." };
  }
  const hazirBant = (ayar as Record<string, unknown> | undefined)?.hazirBant;
  if (hazirBant !== undefined && typeof hazirBant !== "boolean") {
    return { ok: false, error: "Yedek dosyası bozuk görünüyor (hazır bant tercihi bozuk)." };
  }
  for (const anahtar of ["rozetSesOnay", "rozetSesKisa", "dokumHatirla"] as const) {
    const v = (ayar as Record<string, unknown> | undefined)?.[anahtar];
    if (v !== undefined && typeof v !== "boolean") {
      return { ok: false, error: "Yedek dosyası bozuk görünüyor (sesli onay tercihi bozuk)." };
    }
  }
  const dokumAcik = d.veriler[DOKUM_ACIK_KEY];
  if (dokumAcik !== undefined && dokumAcik !== "1" && dokumAcik !== "0") {
    return { ok: false, error: "Yedek dosyası bozuk görünüyor (döküm seçimi bozuk)." };
  }
  return { ok: true, yedek: d as Yedek };
}

/** Yüklemeden önce dosyayı doğrulayıp içeriğini özetler; hiçbir şey yazmaz. */
export function yedekOnizleme(data: unknown): YedekOnizleme {
  const r = yedekDogrula(data);
  if (!r.ok) return r;
  return { ok: true, ozet: yedekOzeti(r.yedek) };
}

/**
 * Yedek nesnesini geçerli oturumun kapsamına yazar.
 * Önce bütünü doğrulanır; bozuksa hiçbir şey yazılmaz.
 */
export function yedekYukle(data: unknown): YukleSonuc {
  const dogrulama = yedekDogrula(data);
  if (!dogrulama.ok) return dogrulama;
  const d = dogrulama.yedek;
  const ayar = d.veriler[AYAR_KEY];
  try {
    let sayi = 0;
    for (const baz of YEREL_VERI_BAZLARI) {
      const v = d.veriler[baz];
      if (Array.isArray(v)) {
        localStorage.setItem(yerelAnahtar(baz), JSON.stringify(v));
        sayi++;
      }
    }
    if (ayar !== undefined) {
      localStorage.setItem(AYAR_KEY, JSON.stringify(ayar));
      sayi++;
    }
    const dokumAcik = d.veriler[DOKUM_ACIK_KEY];
    if (dokumAcik === "1" || dokumAcik === "0") {
      localStorage.setItem(DOKUM_ACIK_KEY, dokumAcik);
      sayi++;
    }
    for (const anahtar of NESNE_ANAHTARLAR) {
      const v = d.veriler[anahtar];
      if (v !== undefined) {
        localStorage.setItem(anahtar, JSON.stringify(v));
        sayi++;
      }
    }
    if (!sayi) return { ok: false, error: "Yedekte aktarılacak veri bulunamadı." };
    return { ok: true, sayi };
  } catch {
    return { ok: false, error: "Yedek yazılamadı; tarayıcı deposu dolu olabilir." };
  }
}

/** Yedeği indirilebilir JSON metnine çevirir. */
export function yedekMetni(y: Yedek): string {
  return JSON.stringify(y, null, 2);
}

const BOLUM_ETIKET: Record<string, string> = {
  "tinios-yerel-notlar": "Notlar",
  "tinios-yerel-favoriler": "Favoriler",
  "tinios-yerel-olcumler": "Ölçümler",
  "tinios-yerel-canlilar": "Eklenen canlılar",
  "tinios-yerel-videolar": "Eklenen videolar",
  "tinios-atlas-olcumler": "Atlas kayıtları",
  "tinios-izleme": "İzleme geçmişi",
  "tinios-video-ilerleme": "Video ilerlemesi",
  "tinios-olaylar": "Hareket günlüğü",
};

/** Yedek özetini tek cümlede, bölüm bölüm sayılarla verir (önek olmadan). */
export function yedekOzetMetni(ozet: YedekOzeti): string {
  if (ozet.bolumSayisi === 0) return "Yedekte aktarılacak veri görünmüyor.";
  const bolumParcalari = ozet.bolumler.map((b) => `${bolumEtiketi(b.anahtar)}: ${b.kayit}`);
  if (ozet.dokumAcik !== null) bolumParcalari.push(`Döküm seçimi: ${ozet.dokumAcik ? "açık" : "kapalı"}`);
  const bolumler = bolumParcalari.length ? ` (${bolumParcalari.join(" · ")})` : "";
  const ek = ozet.ekNesneler.length ? ", dinleme sayaçları ve Avcı puanı dahil" : "";
  const ayar = ozet.ayarVar ? (ozet.hazirBant === null ? `dahil (${ozet.ayarAlanSayisi} alan)` : `dahil (${ozet.ayarAlanSayisi} alan, hazır bant tercihi ${ozet.hazirBant ? "açık" : "kapalı"})`) : "yok";
  const sesli = `${ozet.sesliOnay === null ? "" : `. Sesli onay: ${ozet.sesliOnay ? "açık" : "kapalı"}`}${ozet.sesliKisa === null ? "" : `. Kısa sesli onay: ${ozet.sesliKisa ? "açık" : "kapalı"}`}${ozet.dokumHatirla === null ? "" : `. Döküm hafızası kalıcı: ${ozet.dokumHatirla ? "açık" : "kapalı"}`}`;
  return `${ozet.bolumSayisi} bölümde ${ozet.listeKayitSayisi} liste kaydı${bolumler}${ek}. Ayarlar: ${ayar}${sesli}.`;
}

/** Döküm uyarı metni; hem önizlemede hem onay düğmesi başlığında aynı söylenir. */
export const DOKUM_UYARI = "Kalıcı döküm tercihi kapalıyken döküm seçimi cihaza yazılmaz; yalnızca oturumda hatırlanır";
/** Kapsam onaylanmışken düğme başlığı metni. */
export const KAPSAM_YAZILACAK = "Bu yedek bu hesabın kapsamına yazılacak";
/** Kapsam onayı beklerken düğme başlığı metni. */
export const KAPSAM_ONAY_ISTE = "Önce farklı kapsama ait olduğunu anladığını işaretle";

/** Farklı kapsama ait yedek uyarısının paragrafi; kapsam yoksa bilinmiyor yazar. */
export function kapsamUyariMetni(kapsam: string | null, gecerliKapsam: string): string {
  return `Bu yedek farklı bir kapsama ait (${kapsam ?? "bilinmiyor"}). Yüklenirse verileri bu hesabın kapsamına (${gecerliKapsam}) yazılır.`;
}

/** Yükleme onayı düğmesinin başlığını kurar: kapsam ve döküm uyarılarını · ile birleştirir; uyarı yoksa undefined. */
export function yuklemeDugmeBasligi(kapsamUyumsuz: boolean, kapsamAnlandi: boolean, dokumUyari: boolean): string | undefined {
  const parcalar: string[] = [];
  if (kapsamUyumsuz) parcalar.push(kapsamAnlandi ? KAPSAM_YAZILACAK : KAPSAM_ONAY_ISTE);
  if (dokumUyari) parcalar.push(DOKUM_UYARI);
  return parcalar.length ? parcalar.join(" · ") : undefined;
}

/** ISO tarihi Türkçe okunur biçime çevirir; çözülemezse olduğu gibi bırakır. */
export function tarihMetni(iso: string | null): string {
  if (!iso) return "bilinmiyor";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
}

/** Önizlemedeki döküm uyarı paragrafının tamamı. */
export function dokumUyariParagrafi(): string {
  return `Bu yedekte döküm seçimi var. ${DOKUM_UYARI}.`;
}

/** Yükleme önizleme satırını kurar: ad — tarih · kapsam — özet metni (önek "Yükleme önizlemesi:" bileşende kalır). */
export function yuklemeOnizlemeSatiri(ad: string, ozet: YedekOzeti): string {
  return `${ad} — Tarih: ${tarihMetni(ozet.disariAktarildi)} · Kapsam: ${ozet.kapsam ?? "bilinmiyor"} — ${yedekOzetMetni(ozet)}`;
}

/** Bölüm anahtarını kullanıcıya görünen adına çevirir; bilinmeyen anahtar olduğu gibi kalır. Anahtarların tek kaynağı YEREL_VERI_BAZLARI'dır. */
export function bolumEtiketi(anahtar: string): string {
  return BOLUM_ETIKET[anahtar] ?? anahtar;
}

/** Normal yükleme düğmesi metni. */
export const YUKLE_DUGME_METNI = "Yedeği yükle";
/** Kapsam uyumsuzken yükleme düğmesi metni. */
export const YUKLE_DUGME_METNI_KAPSAM = "Bu hesaba yükle";

/** Yükleme onay düğmesinin görünen metnini kurar. */
export function yuklemeDugmeMetni(kapsamUyumsuz: boolean): string {
  return kapsamUyumsuz ? YUKLE_DUGME_METNI_KAPSAM : YUKLE_DUGME_METNI;
}

const AYAR_ETIKET: Record<string, string> = {
  wallpaper: "Duvar kağıdı",
  boot: "Açılış ekranı",
  calm: "Hareketi azalt",
  tema: "Tema",
  hatirlatma: "Hatırlatma",
  hazirBant: "Hazır bant",
  rozetSesOnay: "Sesli onay",
  rozetSesKisa: "Kısa sesli onay",
  dokumHatirla: "Döküm hafızası kalıcı",
};

const ACIK_KAPALI_ALANLAR = new Set(["boot", "calm", "hatirlatma", "hazirBant", "rozetSesOnay", "rozetSesKisa", "dokumHatirla"]);

/** Ayar dökümü satırlarını kurar: bilinen alanlarda etiket + değer, diğerlerinde yalnız etiket. Duvar adları bileşen katmanından verilir. */
export function ayarSatirMetinleri(ayarAlanlari: string[], ayarDegerleri: Record<string, unknown>, duvarEtiketleri: Record<string, string>): string[] {
  return ayarAlanlari.map((a) => {
    const etiket = AYAR_ETIKET[a] ?? a;
    const deger = ayarDegerleri[a];
    if (typeof deger === "boolean" && ACIK_KAPALI_ALANLAR.has(a)) return `${etiket}: ${deger ? "açık" : "kapalı"}`;
    if (a === "wallpaper" && typeof deger === "string") return `${etiket}: ${duvarEtiketleri[deger] ?? deger}`;
    if (a === "tema" && typeof deger === "string") return `${etiket}: ${deger === "acik" ? TEMA_ACIK_ETIKETI : deger === "koyu" ? TEMA_KOYU_ETIKETI : deger}`;
    return etiket;
  });
}

/** Açılabilir ayar dökümünün özet başlığı (summary metni). */
export function ayarDokumBasligi(alanSayisi: number): string {
  return `Ayar alanları (${alanSayisi})`;
}

/** Yedek araç düğme ve etiket metinleri (tek kaynaktan). */
export const ICERIGI_GOSTER_METNI = "İçeriği göster";
export const YEDEGI_INDIR_METNI = "Yedeği indir";
export const YEDEKTEN_YUKLE_METNI = "Yedekten yükle";
export const YEDEK_DOSYASI_SEC_ETIKETI = "Yedek dosyası seç";
export const VAZGEC_METNI = "Vazgeç";
export const YEDEK_YUKLENDI_METNI = "Yedek yüklendi; sayfa yenileniyor…";
export const YUKLEME_ONIZLEME_BASLIGI = "Yükleme önizlemesi:";
export const KAPSAM_ANLADIM_METNI = "Farklı kapsama ait olduğunu anladım";

/** Yedek araçlarındaki ileti ve uyarı kimlikleri; aria-describedby bağları bu tek kaynaktan beslenir. */
export const YEDEK_HATA_ID = "yedek-hata";
export const YEDEK_BILGI_ID = "yedek-bilgi";
export const YEDEK_DOKUM_UYARI_ID = "yedek-dokum-uyarisi";
export const YEDEK_KAPSAM_UYARI_ID = "yedek-kapsam-uyarisi";

/** "İçeriği göster" sonrası özet satırı: önek + özet metni. */
export function yedekOzetiSatiri(ozet: YedekOzeti): string {
  return `Yedek özeti: ${yedekOzetMetni(ozet)}`;
}

/** Yedek dosyası çözümlenemezse gösterilecek ileti. */
export const YEDEK_OKUNAMADI_METNI = "Yedek dosyası okunamadı (geçerli bir JSON değil).";

/** Veri yedeği bölümünün açıklama paragrafı (tek kaynaktan). */
export const YEDEK_BOLUM_ACIKLAMASI = "Notlarınız, favorileriniz, ölçümleriniz, Atlas kayıtlarınız ve ayarlarınız (tema, duvar kâğıdı, hazır bant tercihi gibi) yalnızca bu tarayıcıda saklanır. Yedeği indirip saklayın; başka tarayıcıya ya da cihaza yükleyerek taşıyabilirsiniz. Şifreniz ve hesap bilgileriniz yedeğe girmez.";
