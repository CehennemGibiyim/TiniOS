/**
 * Derleme modu: sunuculu (varsayılan) ya da statik (GitHub Pages gibi sunucusuz barındırma).
 * Statik mod `NEXT_PUBLIC_TINIOS_STATIK=1` ile derlenir; Pages iş akışı bunu otomatik yapar.
 * Bu dosya tarayıcıda da kullanılır; yalnızca `NEXT_PUBLIC_` değişkenlerine bakar.
 */
export const STATIK = process.env.NEXT_PUBLIC_TINIOS_STATIK === "1";

/** Alt yol önekli barındırmada (örn. `/TiniOS`) sayfa ve varlıkların önüne eklenir. Boşsa kök dizin. */
export const BASE = (process.env.NEXT_PUBLIC_TINIOS_BASE ?? "").replace(/\/$/, "");

/** `/giris`, `/duvar/orman.jpg` gibi kök-başlangıçlı yolları öneksizken aynen, alt yolda önekli döndürür. */
export const yolda = (p: string): string => (BASE && p.startsWith("/") ? `${BASE}${p}` : p);

/** Statik sürümde sunucu gerektiren özelliklerin kullanıcıya gösterilen ortak açıklaması. */
export const STATIK_NOTU =
  "Bu istek yalnızca sunuculu sürümde çalışır (ör. gerçek hesap oturumları). Statik sürümde arşiv, Yaşam Ağacı, Frekans Atlası ölçümü, belgesel arama ve altyazı çevirisi tarayıcıdan doğrudan kaynaklara bağlanarak çalışır; yerel kayıtlarınız bu cihazda tutulur.";

/** Yerel (statik) hesabın tarayıcıdaki anahtarları */
export const YEREL_HESAP_KEY = "tinios-hesap";
export const YEREL_MISAFIR_KEY = "tinios-misafir-yerel";

/** Frekans haritası sürükleme ipucunun bu cihazda görülüp görülmediği */
export const HARITA_SURUKLE_IPUCU_KEY = "tinios-harita-surukle-ipucu";
/** Ayarlar'dan ipucu sıfırlanınca yayımlanan olay (açık Arşiv anında yeniden gösterir). */
export const HARITA_IPUCU_SIFIRLA_EVENT = "tinios-harita-ipucu-sifirla";

/** Ayar dökümünün açık/kapalı seçimini cihazda saklayan anahtar (tercih açıksa kullanılır). */
export const DOKUM_ACIK_KEY = "tinios-dokum-acik";

export type YerelHesap = { name: string; email: string; guest: boolean };

export function yerelHesap(): YerelHesap | null {
  try {
    const raw = localStorage.getItem(YEREL_HESAP_KEY);
    if (raw) {
      const v = JSON.parse(raw) as Partial<YerelHesap>;
      if (typeof v.name === "string" && v.name) return { name: v.name, email: typeof v.email === "string" ? v.email : "", guest: !!v.guest };
    }
    if (localStorage.getItem(YEREL_MISAFIR_KEY) === "1") return { name: MISAFIR_ADI, email: "", guest: true };
  } catch {}
  return null;
}

export function yerelHesapYaz(h: YerelHesap): void {
  try {
    localStorage.setItem(YEREL_HESAP_KEY, JSON.stringify(h));
    localStorage.removeItem(YEREL_MISAFIR_KEY);
  } catch {}
}

/** Açık yönlendirme (open redirect) engeli: yalnızca site içi yollar kabul edilir. */
export function safeNext(v: unknown): string {
  if (typeof v !== "string") return "/";
  const s = v.trim();
  return s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") ? s : "/";
}

export function yerelHesapSil(): void {
  try {
    localStorage.removeItem(YEREL_HESAP_KEY);
    localStorage.removeItem(YEREL_MISAFIR_KEY);
  } catch {}
}

/* ---- Hesap kapsamı: kişisel kayıtlar oturum sahibine göre ayrılır ---- */

const epostaAnahtar = (e: string) => e.trim().toLocaleLowerCase("tr");

/** Oturumun veri kapsamı: hesabın e-postası ya da "misafir". */
export const yerelKapsam = (h: YerelHesap | null = yerelHesap()): string =>
  !h || h.guest || !h.email ? "misafir" : epostaAnahtar(h.email);

/** Taban anahtarın hesap kapsamlı karşılığı: `tinios-yerel-notlar:ornek@eposta.com` */
export const yerelAnahtar = (baz: string): string => `${baz}:${yerelKapsam()}`;

/**
 * Kapsamlı anahtarı okur; kapsam kaydı yoksa eski tekil (kapsamsız) anahtardaki
 * veriyi bu kapsama tek seferlik taşır. Eski sürümden kalan kayıtlar kaybolmaz.
 */
export function yerelOku(anahtar: string): string | null {
  try {
    const scoped = anahtar.includes(":") ? anahtar : yerelAnahtar(anahtar);
    const v = localStorage.getItem(scoped);
    if (v !== null) return v;
    const baz = scoped.slice(0, scoped.lastIndexOf(":"));
    const legacy = localStorage.getItem(baz);
    if (legacy !== null) {
      localStorage.setItem(scoped, legacy);
      localStorage.removeItem(baz);
      return legacy;
    }
    return null;
  } catch {
    return null;
  }
}

/** Kişisel verilerin taban anahtarları (kapsam taşıma/migration için ortak liste). */
export const YEREL_VERI_BAZLARI = [
  "tinios-yerel-notlar",
  "tinios-yerel-favoriler",
  "tinios-yerel-olcumler",
  "tinios-yerel-canlilar",
  "tinios-yerel-videolar",
  "tinios-atlas-olcumler",
  "tinios-izleme",
  "tinios-video-ilerleme",
  "tinios-olaylar",
] as const;

/**
 * Misafir kapsamında biriken veriyi hesaba taşır (sunuculu sürümdeki misafir
 * çalışma alanı aktarımının statik karşılığı). Hedef kapsamda kayıt varsa
 * üstüne yazılmaz; misafir kopyası her durumda temizlenir.
 */
export function yerelMisafirVerisiniTasi(eposta: string): void {
  const hedef = epostaAnahtar(eposta);
  if (!hedef || hedef === "misafir") return;
  try {
    for (const baz of YEREL_VERI_BAZLARI) {
      const g = `${baz}:misafir`;
      const t = `${baz}:${hedef}`;
      const gv = localStorage.getItem(g);
      if (gv !== null && localStorage.getItem(t) === null) localStorage.setItem(t, gv);
      if (gv !== null) localStorage.removeItem(g);
    }
  } catch {}
}

/* ---- Statik kayıt defteri: ad ve şifre özeti çıkıştan sonra da kalır ---- */

export const YEREL_HESAPLAR_KEY = "tinios-hesaplar";
type YerelKayit = { name: string; salt: string; hash: string };

function hesaplarOku(): Record<string, YerelKayit> {
  try {
    const v = JSON.parse(localStorage.getItem(YEREL_HESAPLAR_KEY) ?? "{}") as unknown;
    return v && typeof v === "object" ? (v as Record<string, YerelKayit>) : {};
  } catch {
    return {};
  }
}
function hesaplarYaz(m: Record<string, YerelKayit>): void {
  try {
    localStorage.setItem(YEREL_HESAPLAR_KEY, JSON.stringify(m));
  } catch {}
}

/** SHA-256 özeti (tarayıcıda); subtle yoksa yerel basit özet. Yalnızca bu cihazda doğrulama içindir. */
async function ozetle(metin: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const buf = await subtle.digest("SHA-256", new TextEncoder().encode(metin));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < metin.length; i++) {
    const c = metin.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  return (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
}

const yeniSalt = () => `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

export type HesapSonucu = { ok: true; name: string } | { ok: false; error: string };

/** Statik kayıtta yeni hesabı deftere işler. Aynı e-posta ikinci kez kayıt olamaz. */
export async function yerelKayitOl(name: string, email: string, password: string): Promise<HesapSonucu> {
  const key = epostaAnahtar(email);
  if (!key.includes("@")) return { ok: false, error: "Geçerli bir e-posta yazın." };
  const m = hesaplarOku();
  if (m[key]) return { ok: false, error: "Bu e-posta zaten kayıtlı. Giriş yap sekmesini kullanın." };
  const salt = yeniSalt();
  m[key] = { name: name.trim() || key.split("@")[0], salt, hash: await ozetle(`${salt}:${password}`) };
  hesaplarYaz(m);
  return { ok: true, name: m[key].name };
}

/**
 * Statik girişte şifreyi defterdeki özetle doğrular; adını aynen döndürür.
 * Eski sürümde defter olmadan açılmış oturum varsa ad korunarak deftere işlenir.
 */
export async function yerelGiris(email: string, password: string): Promise<HesapSonucu> {
  const key = epostaAnahtar(email);
  const kayit = hesaplarOku()[key];
  if (kayit) {
    const h = await ozetle(`${kayit.salt}:${password}`);
    if (h !== kayit.hash) return { ok: false, error: "Şifre yanlış. Kayıt olurken kullandığınız şifreyi yazın." };
    return { ok: true, name: kayit.name };
  }
  const aktif = yerelHesap();
  if (aktif && !aktif.guest && epostaAnahtar(aktif.email) === key) {
    const salt = yeniSalt();
    const m = hesaplarOku();
    m[key] = { name: aktif.name, salt, hash: await ozetle(`${salt}:${password}`) };
    hesaplarYaz(m);
    return { ok: true, name: aktif.name };
  }
  return { ok: false, error: "Bu e-posta bu tarayıcıda kayıtlı değil. Kayıt ol sekmesinden hesap oluşturun." };
}

/** Statik hesapta şifre değiştirme: mevcut şifre doğrulanır, yeni özet yazılır. */
export async function yerelSifreDegistir(email: string, eski: string, yeni: string): Promise<HesapSonucu> {
  const key = epostaAnahtar(email);
  if (yeni.length < 8) return { ok: false, error: "Yeni şifre en az 8 karakter olmalı." };
  const yaz = async (name: string) => {
    const salt = yeniSalt();
    const m = hesaplarOku();
    m[key] = { name, salt, hash: await ozetle(`${salt}:${yeni}`) };
    hesaplarYaz(m);
    return { ok: true as const, name };
  };
  const kayit = hesaplarOku()[key];
  if (!kayit) {
    // Deftere işlenmemiş eski oturum: girişteki benimsenme yoluyla önce doğrula.
    const aktif = yerelHesap();
    if (aktif && !aktif.guest && epostaAnahtar(aktif.email) === key) {
      const g = await yerelGiris(email, eski);
      if (!g.ok) return { ok: false, error: "Mevcut şifre yanlış." };
      return yaz(g.name);
    }
    return { ok: false, error: "Bu e-posta bu tarayıcıda kayıtlı değil." };
  }
  if ((await ozetle(`${kayit.salt}:${eski}`)) !== kayit.hash) return { ok: false, error: "Mevcut şifre yanlış." };
  return yaz(kayit.name);
}

/* ---- İstasyon ölçümünden "Canlı Ekle" formuna taslak aktarımı ---- */

export const TASLAK_CANLI_KEY = "tinios-taslak-canli";
export type TaslakCanli = { min: number; peak: number; max: number; label: string };

export function taslakCanliYaz(t: TaslakCanli): void {
  try {
    localStorage.setItem(TASLAK_CANLI_KEY, JSON.stringify(t));
  } catch {}
}

/** Taslağı okur ve tüketir (form açıldığında bir kez uygulanır). Bozuksa null. */
export function taslakCanliOku(): TaslakCanli | null {
  try {
    const raw = localStorage.getItem(TASLAK_CANLI_KEY);
    if (!raw) return null;
    localStorage.removeItem(TASLAK_CANLI_KEY);
    const v = JSON.parse(raw) as Partial<TaslakCanli>;
    const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : null);
    const min = n(v.min), peak = n(v.peak), max = n(v.max);
    if (min == null || peak == null || max == null) return null;
    return { min, peak, max, label: typeof v.label === "string" ? v.label.slice(0, 120) : "" };
  } catch {
    return null;
  }
}

/* ---- Özel duvar kağıdı (kullanıcının spektrum görüntüsü, cihaz ayarı) ---- */

export const OZEL_DUVAR_KEY = "tinios-ayar-duvar";

export function ozelDuvarOku(): string | null {
  try {
    const v = localStorage.getItem(OZEL_DUVAR_KEY);
    return v && v.startsWith("data:image/") ? v : null;
  } catch {
    return null;
  }
}

/** Özel duvar kağıdını yazar; depo doluysa false döner. */
export function ozelDuvarYaz(dataUrl: string): boolean {
  try {
    localStorage.setItem(OZEL_DUVAR_KEY, dataUrl);
    return true;
  } catch {
    return false;
  }
}

/** Duvar kağıdı kimliğinin CSS url(...) değeri (özel duvar destekli). */
export function duvarURL(id: string): string {
  if (id === "ozel") {
    const ozel = ozelDuvarOku();
    if (ozel) return `url("${ozel}")`;
    return `url(${yolda("/duvar/orman.jpg")})`;
  }
  return `url(${yolda(`/duvar/${id}.jpg`)})`;
}

/** Yerel günün YYYY-MM-DD biçimi (günlük hatırlatma kilidi için). */
export function bugunTarih(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Şifre ve oturum bölümünün sabit metinleri (tek kaynaktan). */
export const SIFRE_UYUSMUYOR_METNI = "Yeni şifreler birbiriyle uyuşmuyor.";
export const SIFRE_DEGISTI_YEREL_METNI = "Şifreniz değiştirildi. Yeni şifreniz yalnızca bu tarayıcıda özetli saklanır.";
export const SIFRE_DEGISTI_OTURUM_METNI = "Şifreniz değiştirildi. Başka cihazlardaki oturumlar kapatıldı.";
export const SIFRE_BILGI_METNI = "Şifre yalnızca bu tarayıcıda özetli saklanır. Çıkış yapsanız da kaydınız (adınız ve verileriniz) burada kalır: aynı e-posta ve şifreyle yeniden girersiniz.";
export const OTURUM_IPTAL_METNI = "İptal et";
export const CIKIS_YAP_METNI = "Çıkış yap";

/** Giriş metinleri: kısa ve kayıt seçenekli (tek kaynaktan). */
export const GIRIS_YAP_METNI = "Giriş yap";
export const GIRIS_YAP_KAYIT_METNI = "Giriş yap / Kayıt ol";

/** Şifre formu etiket ve düğme metinleri (yerel ve sunuculu form aynı metinleri kullanır). */
export const SIFRE_DEGISTIR_ETIKETI = "Şifre değiştir";
export const MEVCUT_SIFRE_METNI = "Mevcut şifre";
export const YENI_SIFRE_METNI = "Yeni şifre";
export const YENI_SIFRE_TEKRAR_METNI = "Yeni şifre (tekrar)";
export const SIFRE_DEGISTIR_METNI = "Şifreyi değiştir";
export const SIFRE_DEGISTIRILIYOR_METNI = "Değiştiriliyor…";
export const SIFRE_KAYDEDILIYOR_METNI = "Kaydediliyor…";

/** Masaüstü düğme metinleri (tek kaynaktan). */
export const PENCERELERI_SIFIRLA_METNI = "Pencereleri sıfırla";
export const EKRAN_KORUYUCU_METNI = "Ekran koruyucu";
export const YENIDEN_BASLAT_METNI = "Yeniden başlat";
export const SURUKLEME_IPUCU_SIFIRLA_METNI = "Sürükleme ipucunu sıfırla";
export const SURUKLEME_IPUCU_SIFIRLA_SAY_METNI = "Sürükleme ipucu yeniden gösterilecek.";

/** Giriş formu metinleri (tek kaynaktan). */
export const GIRIS_BASLIK_METNI = "Canlıların frekans işletim sistemine giriş";
export const SIFRE_SIFIRLAMA_BASLIK_METNI = "Şifrenizi sıfırlama bağlantısı gönderelim";
export const YENI_SIFRE_BASLIK_METNI = "Yeni şifrenizi belirleyin";
export const GIRIS_GRUP_ETIKETI = "Giriş ya da kayıt";
export const KAYIT_OL_METNI = "Kayıt ol";
export const GIRIS_BEKLE_METNI = "Bekleyin…";
export const HESABIMI_OLUSTUR_METNI = "Hesabımı oluştur";
export const SIFIRLAMA_GONDER_METNI = "Sıfırlama bağlantısı gönder";
export const SIFREMI_SIFIRLA_METNI = "Şifremi sıfırla";
export const GIRISE_DON_METNI = "Giriş ekranına dön";
export const SIFRE_METNI = "Şifre";
export const SIFRENIZ_IPUCU_METNI = "Şifreniz";
export const SIFRE_IPUCU_METNI = "En az 8 karakter";
export const SIFRE_TEKRAR_IPUCU_METNI = "Şifrenizi yineleyin";
export const KAYIT_IPUCU_METNI = "En az 8 karakter; uzun ve akılda kalıcı bir tümce önerilir.";
export const GIZLE_METNI = "Gizle";
export const GOSTER_METNI = "Göster";
export const SIFRE_SIFIRLANAMADI_METNI = "Şifre sıfırlanamadı.";
export const SIFRE_SIFIRLANDI_METNI = "Şifreniz sıfırlandı. Yeni şifrenizle giriş yapın.";
export const GIRIS_ISTEK_ALINAMADI_METNI = "İstek alınamadı.";
export const SIFIRLAMA_EPOSTA_METNI = "E-posta sistemde kayıtlıysa başında şifre sıfırlama bağlantısı olan bir e-posta gönderildi. Bağlantı 1 saat geçerlidir.";
export const GIRIS_YAPILAMADI_METNI = "Giriş yapılamadı. Yeniden deneyin.";
export const SUNUCU_ULASILAMADI_METNI = "Sunucuya ulaşılamadı. Bağlantınızı denetleyip yeniden deneyin.";
export const MISAFIR_GIRIS_ACILAMADI_METNI = "Misafir girişi açılamadı. Yeniden deneyin.";
export const HESAP_AYARLARI_METNI = "Hesap ayarları";

/** Ayarlar bölüm başlıkları (tek kaynaktan). */
export const AYAR_BASLIK_HESAP = "Hesap";
export const AYAR_BASLIK_VERI_YEDEGI = "Veri yedeği";
export const AYAR_BASLIK_TEMA = "Tema";
export const AYAR_BASLIK_HATIRLATMA = "Hatırlatma";
export const AYAR_BASLIK_DUVAR = "Duvar kağıdı";
export const AYAR_BASLIK_ARSIV = "Arşiv";
export const AYAR_BASLIK_SES_GORUNUM = "Ses ve görünüm";
export const AYAR_BASLIK_VERI_KAYNAKLARI = "Veri kaynakları";
export const ACIK_OTURUMLAR_METNI = "Açık oturumlar";
export const OTURUMLAR_YUKLENIYOR_METNI = "Oturumlar yükleniyor…";

/** Ayar anahtarlarının etiket ve açıklama metinleri (tek kaynaktan). */
export const SES_DUZEYI_METNI = "Ses düzeyi";
export const HAZIR_BANT_TOGGLE_ACIKLAMASI = "Arşiv'de hazır aralık (İnsan kulağı vb.) seçince uyumlu bant süzgecini de uygular. Tercih bu cihazda saklanır; paylaşılan bağlantıdaki değer oturumluk olarak önceliklidir.";
export const TOGGLE_ACILIS_ETIKETI = "Açılış ekranı";
export const TOGGLE_ACILIS_ACIKLAMASI = "Her yeni oturumda TınıOS başlangıç ekranı gösterilir.";
export const TOGGLE_HAREKET_ETIKETI = "Hareketi azalt";
export const TOGGLE_HAREKET_ACIKLAMASI = "Portre titreşimi ve pencere animasyonları durur.";
export const TOGGLE_SESLI_ONAY_ETIKETI = "Geçici işaretlerde sesli onay";
export const TOGGLE_SESLI_ONAY_ACIKLAMASI = "Sürükleme özeti, odak halkası veya satır vurgusu Esc ile (özet ayrıca × ile) kapatılınca kısa bir onay okunur. Kendiliğinden kapanışta ses çıkmaz; tercih bu cihazda saklanır.";
export const TOGGLE_KISA_SESLI_ONAY_ETIKETI = "Kısa sesli onay";
export const TOGGLE_KISA_SESLI_ONAY_ACIKLAMASI = "Açıksa onaylar duruma özel metin yerine yalnızca “Tamam.” okunur.";

/** Giriş formu alan metinleri ve misafir adı (tek kaynaktan). */
export const ADINIZ_METNI = "Adınız";
export const ADINIZ_IPUCU_METNI = "ör. Elif Deniz";
export const EPOSTA_ETIKETI = "E-posta";
export const EPOSTA_IPUCU_METNI = "ornek@eposta.com";
export const SIFREMI_UNUTTUM_METNI = "Şifremi unuttum";
export const MISAFIR_GEZ_METNI = "Misafir olarak gez";
export const YA_DA_METNI = "ya da";
export const MISAFIR_ADI = "Misafir";
export const HARITA_IPUCU_YAYIN_GECIKMESI_MS = 250;

export const GIRIS_ALT_METNI = "Hesabınızla notlarınız, favorileriniz ve ölçümleriniz kullandığınız cihaza bağlı kalmaz. Misafir olarak biriktirdikleriniz, giriş yaptığınızda hesabınıza taşınır.";
export const STATIK_NOT_METNI = "Bu, GitHub Pages statik sürümüdür: sunucu olmadığından hesap yalnızca bu tarayıcıda saklanır ve verileriniz cihazınızda kalır.";

/** Bölüm açıklama ve düğme metinleri (tek kaynaktan). */
export const TEMA_ACIK_ETIKETI = "Açık";
export const TEMA_KOYU_ETIKETI = "Koyu";
export const TEMA_ACIKLAMASI = "Pencere ve panellerin aydınlığı. Masaüstü kabuğu her temada koyu kalır; Belgesel ve Radyo kendi koyu tasarımlarını korur.";
export const HATIRLATMA_ACIKLAMASI = "Açarsanız, her gün bir kez günün canlısı için bildirim alırsınız. Bildirim yalnızca TınıOS açıkken gelir; dokununca canlı dosyası açılır ve sesi çalar.";
export const HATIRLATMA_ACIK_METNI = "Hatırlatma açık — kapatmak için dokunun";
export const HER_GUN_HATIRLAT_METNI = "Her gün hatırlat";
export const BILDIRIM_DESTEKSIZ_METNI = "Bu tarayıcı sistem bildirimlerini desteklemiyor.";
export const BILDIRIM_IZIN_RED_METNI = "Bildirim izni tarayıcıda reddedilmiş; hatırlatma için adres çubuğundaki kilit simgesinden izin vermeniz gerekir.";
export const KENDI_SPEKTRUMUM_METNI = "Kendi spektrumum";
export const DOKUM_HATIRLA_ETIKETI = "Döküm seçimini cihazda hatırla";
export const DOKUM_HATIRLA_ACIKLAMASI = "Açıkken ayar dökümünün açık/kapalı seçimi bu cihazda saklanır; kapalıyken seçim yalnızca oturumda hatırlanır.";
export const VERI_KAYNAKLARI_METNI = "Tür adları ve sınıflandırma: GBIF ve iNaturalist. Fotoğraf, video ve ses kayıtları: iNaturalist gönüllüleri, Wikimedia Commons, Wikipedia ve Pexels; lisansı her öğenin yanında yazar. Makaleler: Europe PMC. Türkçe ad eşleştirme: Wikidata. Duvar kağıtları ile Vibrio ve Supersonus temsili görselleri yapay zekâ ile üretildi. Türkçe seslendirme tarayıcının Web Speech API motorunu kullanır.";

/** Görev çubuğu etiket ve metinleri (tek kaynaktan). */
export const BASLAT_ETIKETI = "Başlat";
export const ANA_EKRAN_ETIKETI = "Ana ekran";
export const GOREV_CUBUGU_ETIKETI = "Görev çubuğu";
export const BASLAT_MENUSU_ETIKETI = "Başlat menüsü";
export const SESI_DURDUR_ETIKETI = "Sesi durdur";
export const SAAT_AYARLAR_ETIKETI = "Saat ve ayarlar";
export const RADYODA_AC_BASLIGI = "Radyoda aç";
export const YUKLENIYOR_METNI = "Yükleniyor";
export const KAYIT_CALIYOR_METNI = "Kayıt çalıyor";
export const SESLI_KOMUT_ETIKETI = "Sesli komut";
export const SESLI_KOMUT_DINLENIYOR_ETIKETI = "Dinleniyor; durdurmak için dokunun";
export const SESLI_KOMUT_IPUCU_METNI = "Sesli komut: “Tini, mavi balinayı aç” gibi söyleyin";

/** Görev çubuğundaki canlı sayacı metni: "{n} canlı işlendi". */
export function canliSayisiMetni(sayi: number): string {
  return `${sayi} canlı işlendi`;
}

export const OYINATICI_ETIKETI = "Oynatıcı";
export const BELGESEL_ARA_ETIKETI = "Belgesel ara";
export const BELGESEL_ARA_YER_TUTUCU = "Belgesel ara: karınca, balina, orman…";
export const DIL_ETIKETI = "Dil";
export const VIDEO_KAYNAGI_ETIKETI = "Video kaynağı";
export const CANLI_SINIFLARI_ETIKETI = "Canlı sınıfları";
export const SON_IZLEDIKLERIN_ETIKETI = "Son izlediklerin";

export const PUAN_DURUMU_ETIKETI = "Puan durumu";
export const ROZETLER_ETIKETI = "Rozetler";
export const OYUN_KIPI_ETIKETI = "Oyun kipi";
export const DUELLO_SECENEKLERI_ETIKETI = "Düello seçenekleri";
export const SECENEKLER_ETIKETI = "Seçenekler";
export const BOLGE_SECENEKLERI_ETIKETI = "Bölge seçenekleri";

export const SINIFLANDIRMA_ETIKETI = "Sınıflandırma";
export const KAYITLAR_ETIKETI = "Kayıtlar";
export const GOZLEM_KAYDINI_AC_ETIKETI = "Gözlem kaydını aç";
export const SECILI_KAYDIN_ANALIZI_ETIKETI = "Seçili kaydın analizi";
export const FREKANS_ETIKETI = "Frekans";
export const BU_GRUPTAN_FREKANSI_ISLENENLER_BASLIGI = "Bu gruptan frekansı işlenenler";

export const CANLI_SPEKTROGRAM_ETIKETI = "Canlı spektrogram";
export const OLCUM_ADI_ETIKETI = "Ölçümün adı";
export const OLCUM_ADI_YER_TUTUCU = "Neyi dinlediniz? (bahçedeki serçe)";
export const KARSILASTIRILACAK_OLCUM_ETIKETI = "Karşılaştırılacak kayıtlı ölçüm";
export const SPEKTRUM_SEKLI_KARSILASTIRMASI_ETIKETI = "Spektrum şekli karşılaştırması";

export const KESIF_YOLU_ILERLEMESI_ETIKETI = "Keşif yolu ilerlemesi";
export const BOLGE_DAGILIMI_ETIKETI = "Bölge dağılımı";
export const MASAUSTU_UYGULAMALARI_ETIKETI = "Masaüstü uygulamaları";
export const BILESENLER_ETIKETI = "Bileşenler";

export const ETKI_YOLU_ETIKETI = "Etki yolu";
export const ETKI_TURU_ETIKETI = "Etki türü";
export const ETKILENEN_CANLI_ARA_ETIKETI = "Etkilenen canlı ara";
export const ETKILENEN_CANLI_ARA_YER_TUTUCU = "Canlı ara";

export const CANLI_ARA_ETIKETI = "Canlı ara";
export const BASLAT_ARA_YER_TUTUCU = "Her canlıyı arayın: karınca, çınar, yunus…";
export const MENUYU_KAPAT_ETIKETI = "Menüyü kapat";

export const DINLE_ETIKETI = "Dinle";
export const SES_INDIR_BASLIK_METNI = "Ses dosyasını cihazınıza indirin";
export const KLASORLER_ETIKETI = "Klasörler";
export const OLCUMU_SIL_ETIKETI = "Ölçümü sil";

export const NOTU_SIL_ETIKETI = "Notu sil";
export const YENI_NOT_ETIKETI = "Yeni not";
export const YENI_NOT_YER_TUTUCU = "Dinlerken ne fark ettiniz?";

export const UYKU_ZAMANLAYICISI_ETIKETI = "Uyku zamanlayıcısı";
export const FREKANS_KADRANI_ETIKETI = "Frekans kadranı";

export const ISLENECEK_GRUP_ETIKETI = "İşlenecek grup";
export const HEDEF_HAYVAN_ETIKETI = "Hedef hayvan";
export const DAL_YOLU_ETIKETI = "Dal yolu";
export const EKRAN_KORUYUCUDAN_CIK_ETIKETI = "Ekran koruyucudan çık";
export const KOMUT_ETIKETI = "Komut";

export const HESAP_MENUSU_ETIKETI = "Hesap menüsü";

export const BU_DALDAN_FREKANSI_ISLENENLER_BASLIGI = "Bu daldan frekansı işlenenler";
export const FREKANS_ATLASI_OLCUMU_BASLIGI = "Frekans Atlası ölçümü";

export const ARSIVE_CANLI_EKLE_BASLIGI = "Arşive canlı ekle";
export const ISTASYON_OLCUMU_AKTARILDI_METNI = "İstasyon ölçümünüz aktarıldı: frekans değerlerini denetleyip adını ve grubunu doldurun.";
export const CANLI_EKLE_ACIKLAMASI = "Frekans aralığını yazın; ses modeli ve frekans portresi kendiliğinden oluşur. Eklediğiniz canlıyı yalnızca bu tarayıcıda siz görürsünüz.";
export const ADI_ETIKETI = "Adı";
export const ADI_YER_TUTUCU = "Leylek";
export const LATINCE_ADI_ETIKETI = "Latince adı";
export const LATINCE_ADI_IPUCU = "Makale taraması için gerekli.";
export const LATINCE_ADI_YER_TUTUCU = "Ciconia ciconia";
export const GRUP_ALAN_ETIKETI = "Grup";
export const YASAM_ALANI_ETIKETI = "Yaşam alanı";
export const YASAM_ALANI_YER_TUTUCU = "Sulak alan";
export const FREKANS_HZ_BASLIGI = "Frekans (Hz)";
export const EN_DUSUK_ETIKETI = "En düşük";
export const BASKIN_ETIKETI = "Baskın";
export const EN_YUKSEK_ETIKETI = "En yüksek";
export const SESIN_BICIMI_ETIKETI = "Sesin biçimi";
export const FOTOGRAF_ETIKETI = "Fotoğraf";
export const FOTOGRAF_IPUCU = "İsteğe bağlı. Yoksa frekans deseni çizilir.";
export const NASIL_URETILIYOR_ETIKETI = "Nasıl üretiliyor";
export const NE_ISE_YARIYOR_ETIKETI = "Ne işe yarıyor";
export const KIME_FAYDASI_VAR_BASLIGI = "Kime faydası var";
export const INSANA_FAYDASI_ETIKETI = "İnsana faydası";
export const KANIT_DUZEYI_ETIKETI = "Kanıt düzeyi";
export const FAYDALANAN_CANLI_ETIKETI = "Faydalanan canlı";
export const BU_CANLIYA_ETKISI_ETIKETI = "Bu canlıya etkisi";
export const KAYNAK_BASLIGI_ETIKETI = "Kaynak başlığı";
export const KAYNAK_BAGLANTISI_ETIKETI = "Kaynak bağlantısı";
export const KAYNAK_BAGLANTISI_YER_TUTUCU = "https://";
export const EKLENIYOR_METNI = "Ekleniyor…";
export const ARSIVE_EKLE_METNI = "Arşive ekle";

export const RADYO_HZ_YER_TUTUCU = "432";
export const YASAM_AGACI_ARA_YER_TUTUCU = "Karınca, sarıçam, Ursus…";
export const VIDEO_BAGLANTISI_ETIKETI = "Video bağlantısı";
export const VIDEO_BAGLANTISI_YER_TUTUCU = "https://www.youtube.com/watch?v=…";
export const NIYET_YER_TUTUCU = "Örn. Mama zamanı, hadi gel…";

export const TURKCE_SES_ALTYAZIYLA_IZLE_METNI = "Türkçe ses ve altyazıyla izle";
export const KAPAT_METNI = "Kapat";
export const BUTUN_DILLER_SECENEGI = "Bütün diller";
export const TURKCE_SES_ALTYAZI_SECENEGI = "Türkçe ses ya da altyazı";
export const INGILIZCE_SECENEGI = "İngilizce";
export const BUTUN_KAYNAKLAR_SECENEGI = "Bütün kaynaklar";
export const BAGLANTIYLA_EKLE_METNI = "Bağlantıyla ekle";
export const BUTUN_SINIFLAR_METNI = "Bütün sınıflar";
export const YENIDEN_DENE_METNI = "Yeniden dene";
export const BELGESELLER_YUKLENIYOR_METNI = "Belgeseller yükleniyor…";
export const VIDEO_ARSIVLERINDE_ARANIYOR_METNI = "Video arşivlerinde aranıyor…";
export const AKRABA_BELGESELLER_NOTU = "Adı geçen bir belgesel bulunamadı. Aşağıda akrabalarının ve sınıfının belgeselleri var; YouTube’da bulduğunuz bir videoyu da “Bağlantıyla ekle” ile buraya alabilirsiniz.";
export const YAKIN_AKRABALARI_BASLIGI = "Yakın akrabaları";
export const SUZGECLE_VIDEO_YOK_METNI = "Bu süzgeçlerle video yok.";
export const ARSIVLERDE_CANLI_ARA_METNI = "Arşivlerde canlı ara";
export const ARANIYOR_METNI = "Aranıyor…";
export const YENI_BELGESEL_BULUNAMADI_METNI = "Yeni bir belgesel bulunamadı.";
export const YOUTUBE_ARAMA_KAPALI_METNI = "YouTube’un tamamında arama burada kapalı. YouTube’da arayıp beğendiğiniz videonun bağlantısını ekleyin; burada oynar.";
export const YOUTUBE_DAHA_FAZLASI_METNI = "Aradığınızı bulamadınız mı? YouTube’da daha fazlası olabilir.";
export const YOUTUBE_DA_ARA_METNI = "YouTube’da ara";
export const IZLENDI_ROZETI_METNI = "İzlendi";
export const SINIFI_ETIKETI = "Sınıfı";
export const SECIN_SECENEGI = "Seçin";
export const DILI_ETIKETI = "Dili";
export const TURKCE_SECENEGI = "Türkçe";
export const TURKCE_ALTYAZI_SECENEGI = "Türkçe altyazı";
export const BILMIYORUM_SECENEGI = "Bilmiyorum";
export const DENETLENIYOR_METNI = "Denetleniyor…";
export const EKLE_IZLE_METNI = "Ekle ve izle";
export const VIDEO_EKLE_ACIKLAMASI = "YouTube videosu ya da oynatma listesi, Dailymotion, Vimeo ve Archive.org bağlantıları çalışır. Eklediğiniz video yalnızca bu tarayıcıda görünür.";
export const OYNATMA_LISTESI_ETIKETI = "Oynatma listesi";
export const videoListedenCikarEtiketi = (başlık: string) => `${başlık} videosunu listeden çıkar`;

export const QR_ILE_PAYLAS_METNI = "QR ile paylaş";
export const QR_ACIKLAMASI = "Telefon kamerasıyla okutun; aynı canlı dosyası açılır.";
export const KOD_URETILIYOR_METNI = "Kod üretiliyor…";
export const KOPYALANDI_METNI = "Kopyalandı";
export const BAGLANTI_KOPYALANAMADI_METNI = "Bağlantı kopyalanamadı; adresi elle kopyalayın.";
export const paylasimKoduEtiketi = (başlık: string) => `${başlık} paylaşım kodu`;
export const qrKoduEtiketi = (başlık: string) => `${başlık} bağlantısının QR kodu`;

export const HANGI_HAYVANA_SESLENIYORSUNUZ_METNI = "Hangi hayvana sesleniyorsunuz?";
export const NE_SOYLEMEK_ISTIYORSUNUZ_METNI = "Ne söylemek istiyorsunuz? (yalnızca notunuz için)";
export const KAYDI_BITIR_METNI = "Kaydı bitir";
export const KONUSMANIZI_KAYDEDIN_METNI = "Konuşmanızı kaydedin (5 sn)";
export const DINLENIYOR_PERDE_ETIKETI = "Dinleniyor… perde:";
export const KAYDIN_ORTANCA_PERDESI_ETIKETI = "Kaydınızın ortanca perdesi:";
export const BANDINA_ORANI_METNI = "bandına oranı ×";
export const NOTUNUZ_ETIKETI = "Notunuz:";
export const NIYET_NOTU_DEVAMI = " — hayvan bu kelimeleri değil, sesinizin perdesi ve duygusunu algılar.";
export const DINLEMEYI_BITIR_METNI = "Dinlemeyi bitir";
export const HAYVANI_DINLE_METNI = "Hayvanı dinle (5 sn)";
export const DOSYA_OLCMEK_ISTASYON_METNI = "Dosya ölçmek için Dinleme İstasyonu";
export const OLCUM_BASKIN_PERDE_ETIKETI = "Ölçüm: baskın perde";
export const IPUCU_ETIKETI = "İpucu:";
export const PUANINIZ_ETIKETI = "Puanınız:";
export const DOGRU_METNI = "doğru";
export const ILK_SORUYU_BASLAT_METNI = "İlk soruyu başlat";
export const SESI_YENIDEN_DINLE_METNI = "Sesi yeniden dinle";
export const YENI_SORU_METNI = "Yeni soru";
export const SIRA_SENDE_ETIKETI = "Sıra sende:";
export const TAKLIT_CUMLESI = " sesini taklit edin. Perdeniz hedefe ne kadar yakın ölçülür.";
export const TAKLIDIMI_OLC_METNI = "Taklidimi ölç (3 sn)";
export const SIZIN_ORTANCA_PERDENIZ_ETIKETI = "Sizin ortanca perdeniz";
export const HEDEF_ETIKETI = ", hedef";
export const PERDE_NEREDEYSE_AYNI_METNI = " — perda neredeyse aynı!";
export const PERDE_YAKIN_METNI = " — yakın; oktav farkına dikkat edin (insan sesi genelde hedefte bir oktav pes kalır).";
export const PERDE_UZAK_METNI = " — uzak; hedef perdeyi önce dinleyip boyundaki titreşimi izleyin.";
export const taklitPuanEtiketi = (puan: number) => `puanınız ${puan}/100`;

export const YASAM_AGACINA_DON_METNI = "Yaşam Ağacı’na dön";
export const ARSIVDE_ISLENDI_ETIKETI = "Bu tür arşivde ayrıntılı olarak işlendi:";
export const ARSIV_DOSYASINI_AC_METNI = "Arşiv dosyasını aç";
export const KAYIT_COZULEMEDI_METNI = "Bu kayıt bu tarayıcıda çözümlenemedi. Listeden başka bir kayıt seçin.";
export const KAYITTA_SES_YOK_METNI = "Kayıtta ölçülebilir bir ses bulunamadı.";
export const ULTRASONIK_KAYIT_NOTU = "Bu grup ultrasesle seslenir; tarayıcı kaydı duyulabilir aralığa indirdiği için burada ölçülemez. Frekans Atlası uygun kayıtları sunucuda gerçek hızında ölçer.";
export const BASKIN_FREKANS_ETIKETI = "Bu kayıtta baskın frekans";
export const EN_GUCLU_FREKANS_ETIKETI = "Bu kayıtta en güçlü frekans";
export const ARASINDA_DOLASIYOR_ETIKETI = " arasında dolaşıyor.";
export const SES_ARKA_PLAN_NOTU = " Ses arka plandan net ayrışmıyor; bu değer uğultu ya da rüzgâr olabilir.";
export const OLCUMU_KAYDET_METNI = "Ölçümü kaydet";
export const TEK_FREKANSI_YOK_METNI = "Tek bir frekansı yok";
export const OLCULUYOR_METNI = "Ölçülüyor…";
export const FREKANS_VERISI_YOK_METNI = "Frekans verisi yok";
export const GRUP_NOTU_METNI = "Bu bir grup; içindeki her canlı başka frekanslar kullanır. Bir türünü seçin ya da kayıtları dinleyin.";
export const GUVENILIR_OLCUM_YOK_METNI = "Bu canlı için henüz güvenilir bir ölçümümüz yok. Adı bilinen türlerin çoğu hiç dinlenmedi.";
export const ISTASYONU_AC_METNI = "Dinleme İstasyonu’nu aç";
export const AKRABALARINDAN_BILINENLER_BASLIGI = "Akrabalarından bilinenler";
export const AKRABA_BULGULAR_NOTU = "Ait olduğu gruplar için yayımlanmış bulgular. Bu türde doğrulanmış sayılmaz.";
export const INSAN_FAYDA_YOK_NOTU = "Bu türün sesinin insana faydasını gösteren bir bulgu arşivimizde yok. Aşağıdaki makale taramasıyla araştırabilirsiniz.";
export const ANSIKLOPEDI_OZETI_BASLIGI = "Ansiklopedi özeti";
export const VIKIPEDI_DE_OKU_METNI = "Vikipedi’de oku";
export const KAYIT_INDIRILIYOR_METNI = "Kayıt indiriliyor ve ölçülüyor…";
export const TUR_METNI = "Tür";

export const ARASTIRMA_PANELI_BASLIGI = "Araştırma Paneli";
export const GORUNUM_ETIKETI = "Görünüm";
export const VERI_HARITASI_SECENEGI = "Veri haritası";
export const DIGER_CANLILARA_SECENEGI = "Diğer canlılara";
export const TUM_ETKI_YOLLARI_SECENEGI = "Tüm etki yolları";
export const DOGRUDAN_DINLEYEREK_SECENEGI = "Doğrudan (dinleyerek)";
export const DOLAYLI_SECENEGI = "Dolaylı (ekosistem, besin)";
export const UYARI_SECENEGI = "Uyarı";
export const BILIMSEL_SECENEGI = "Bilimsel";
export const YOK_SECENEGI = "Yok";
export const TUM_ETKILER_SECENEGI = "Tüm etkiler";
export const YARAR_GORENLER_SECENEGI = "Yarar görenler";
export const ZARAR_GORENLER_SECENEGI = "Zarar görenler";
export const TEPKI_VERENLER_SECENEGI = "Tepki verenler";
export const KANIT_NOTU = "Kanıt gücüne göre sıralı. Hiçbir ses tedavi olarak önerilmiyor.";
export const KANIT_DUZEYLERI_METNI = "Kanıt düzeyleri";
export const ETKI_BULUNAMADI_METNI = "Bu aramaya uyan bir etki yok.";
export const VERI_HARITASI_ACIKLAMASI = "“Bütün canlılar” ne demek? Adı konmuş tür sayısı milyonlarla ölçülüyor; frekansı bilinenler bunun çok küçük bir parçası. Harita bu boşluğu gösteriyor.";
export const KURESEL_SAYILAR_YUKLENIYOR_METNI = "Küresel sayılar toplanıyor…";
export const ALEM_ETIKETI = "Âlem";
export const TUR_ADI_ETIKETI = "Tür adı";
export const SESLI_TUR_ETIKETI = "Sesli tür";
export const HER_1000_TURDEN_DINLENEN_ETIKETI = "Her 1.000 türden dinlenen";
export const ARSIVDE_ETIKETI = "Arşivde";
export const ACILABILEN_TUR_ADI_ETIKETI = "Açılabilen tür adı";
export const GBIF_OMURGA_ETIKETI = "GBIF omurga taksonomisi";
export const SES_KAYDI_OLAN_TUR_ETIKETI = "Ses kaydı olan tür";
export const INATURALIST_ETIKETI = "iNaturalist";
export const ATLASTA_OLCULEN_TUR_ETIKETI = "Atlasta ölçülen tür";
export const KAYITLARDAN_OTOMATIK_OLCUM_ETIKETI = "Kayıtlardan otomatik ölçüm";
export const KAYNAKLARIYLA_ISLENEN_ETIKETI = "Kaynaklarıyla işlenen";
export const TINIos_ARSIVI_ETIKETI = "TınıOS arşivi";
export const CUBUK_NOTU_ILK = "Çubuk 1.000’de 10’da dolar. Sayılar";
export const TARIH_ALINDI_NOTU = "tarihinde alındı. Bitki ve mantar gözlemlerindeki kayıtlar çoğunlukla ortam sesidir.";
export const HENUZ_ADI_KONMAMIS_ILK = "Henüz adı konmamış canlılar daha da fazla: yaklaşık 8,7 milyon ökaryot türü olduğu (";
export const MIKROP_NOT_ORAT = "), mikrop türlerinin ise 1 trilyonu bulabileceği (";
export const TAHMIN_NOT_SON = ") tahmin ediliyor. Evrende yaşam olduğunu bildiğimiz tek yer Dünya.";
export const BOSLUGU_KAPAT_METNI = "Boşluğu kapat: Frekans Atlası";
export const YASAM_AGACINI_GEZ_METNI = "Yaşam Ağacı’nda gez";
export const KENDINIZ_DINLEYIN_METNI = "Kendiniz dinleyin ve ölçün";

export const YONTEM_BASLIK_SES_GERCEK = "Duyduğunuz ses ne kadar gerçek?";
export const YONTEM_BASLIK_UC_KAYNAK = "Bir sayının üç ayrı kaynağı";
export const YONTEM_BASLIK_TEK_KOD = "Bir canlının tek bir “kodu” yoktur";
export const YONTEM_BASLIK_BELGESEL = "Belgeseller";
export const YONTEM_BASLIK_GUVENLI = "Güvenli dinleme";
export const GERCEK_KAYIT_ETIKETI = "Gerçek kayıt";
export const SES_MODELI_ETIKETI = "Ses modeli";
export const SAF_TON_ETIKETI = "Saf ton";
export const ARSIVDE_ISLENMIS_ETIKETI = "Arşivde işlenmiş";
export const KAYITTAN_OTOMATIK_OLCUM_ETIKETI = "Kayıttan otomatik ölçüm";
export const ATLAS_OLCUMU_ETIKETI = "Atlas ölçümü";
export const AKRABA_BILGISI_ETIKETI = "Akraba bilgisi";
export const GERCEK_KAYIT_ACIKLAMASI = "Wikimedia Commons’taki açık lisanslı arazi kayıtları. Bazıları duyulabilsin diye hızlandırılmış ya da yavaşlatılmıştır; sayfasında yazar.";
export const SES_MODELI_ACIKLAMASI = "Yayımlanmış frekans ve ritim bilgisinden bilgisayarda kurulan ses. Canlının sesinin yaklaşık bir taslağıdır, kaydı değildir.";
export const SAF_TON_ACIKLAMASI = "Yalnızca baskın frekans. İnsan 20 Hz’in altını ve 20 kHz’in üstünü duyamadığı için bu tonlar ikiye katlanarak ya da bölünerek duyulur aralığa taşınır.";
export const ARSIVDE_ISLENMIS_ACIKLAMASI = "Kaynaklarına bağlantı verilen, elle işlenen canlılar. Sayı her zaman ses değildir: titreşim, kamçı dönüşü ya da algılanan frekans olabilir; başlığın altında yazar.";
export const KAYITTAN_OTOMATIK_OLCUM_ACIKLAMASI = "Dünyadaki gönüllü kayıtlarından hesaplanır: kaydın her anında uğultudan ayrışan ses bulunur, sonra zaman içinde en baskın frekans alınır. Saha kayıtlarının pes bölgesi çoğunlukla rüzgâr ve motor uğultusudur; bu yüzden ötücü kuş, çekirge, ağustos böceği ve kemirgenlerde 1 kHz’in, diğerlerinde 200 Hz’in altına bakılmaz, sürekli pes tonlar da arka plan sayılır. Yarasalar yalnızca yüksek hızlı kayıtlardan ölçülür. Kayıtta başka bir canlı baskınsa değer yanlış çıkabilir.";
export const ATLAS_OLCUMU_ACIKLAMASI = "Frekans Atlası’nın sunucuda, tek bir kayıttan yaptığı otomatik ölçüm. Arka plandan ayrışmayanlar haritaya alınmaz.";
export const AKRABA_BILGISI_ACIKLAMASI = "Türün ait olduğu grup için yayımlanmış bulgu. O tür için ölçüm sayılmaz.";
export const YONTEM_FREKANS_YOK_NOTU = "Hiçbiri yoksa “Frekans verisi yok” yazar. Uydurma değer üretilmez.";
export const KANIT_DUZEYLERI_NOTU = "Düzeyleri bu arşivi hazırlarken kaynakları okuyarak biz verdik; resmî bir sınıflama değildir. Kaynaklara her canlının sayfasından ulaşabilirsiniz.";
export const TEK_KOD_ACIKLAMASI = "Canlılar tek bir frekans yaymaz; sesleri bir aralığa yayılır, bireye, yaşa ve sıcaklığa göre değişir. Gösterilen sayı en belirgin ya da en çok bildirilen frekanstır. Bitki ve maya gibi canlılarda ölçülen şey ses değil, titreşim ya da algılanan frekans olabilir; sayfasında belirtilir.";
export const BELGESEL_YONTEM_ACIKLAMASI = "Belgesel arşivi; YouTube, Dailymotion ve Archive.org’daki filmleri canlı sınıflarına ayırır ve kendi oynatıcılarında gösterir. Katalog elle seçildi, her videonun oynatılabildiği denetlendi; içeriklerinin bilimsel doğruluğu tek tek incelenmedi. Archive.org videolarının altyazısı Türkçeye çevrilip Türkçe seslendirilebilir; diğer kaynaklarda videonun kendi altyazı ve ses seçenekleri kullanılır.";
export const GUVENLI_DINLEME_METNI = "Sesi düşük açıp yavaşça yükseltin. Tiz ve sürekli tonları kulaklıkla uzun süre dinlemeyin. Buradaki sesler tedavi yerine geçmez.";
export const KANIT_DUZEYI_3_ACIKLAMASI = "Etki tarımda ya da klinikte yerleşik; birbirini destekleyen çok sayıda çalışma var.";
export const KANIT_DUZEYI_2_ACIKLAMASI = "Kontrollü deney ya da derleme var; etki kısa süreli, dolaylı veya her koşulda doğrulanmamış.";
export const KANIT_DUZEYI_1_ACIKLAMASI = "Küçük, erken ya da dolaylı çalışmalar. Umut verici olabilir, karar vermeye yetmez.";
export const KANIT_DUZEYI_0_ACIKLAMASI = "Arşivde dayanak yok ya da iddia sınandı ve doğrulanmadı.";

export const CANLI_BULUNAMADI_METNI = "Bu canlı bu tarayıcıda bulunamadı.";
export const ARSIVI_AC_METNI = "Arşivi aç";
export const OS_ADI = "TınıOS";
export const CANLI_ARA_MENU_METNI = "Canlı ara…";
export const DUVAR_KAGIDINI_DEGISTIR_METNI = "Duvar kağıdını değiştir";
export const TUMUNU_KUCULT_METNI = "Tümünü küçült";
export const PENCERELERI_DIZ_METNI = "Pencereleri diz";
export const UCBIRIMI_AC_METNI = "Uçbirimi aç";
export const AYARLAR_MENU_METNI = "Ayarlar";
export const sonDinledigimiCalEtiketi = (ad: string) => `Son dinlediğimi çal (${ad})`;

export const ISTASYON_BASLIGI = "Dinleme İstasyonu";
export const SPEKTRUMU_INDIR_METNI = "Spektrumu indir (PNG)";
export const DUVAR_KAGIDI_YAP_METNI = "Duvar kağıdı yap";
export const SES_DOSYASI_SECIN_METNI = "Ses dosyası seçin";
export const DOSYADA_SES_YOK_METNI = "Dosyada ölçülebilir bir ses bulunamadı.";
export const CANLI_OLARAK_EKLE_METNI = "Canlı olarak ekle";
export const OLCUM_AKTARILDI_METNI = "Ölçüm değerleri Canlı Ekle formuna aktarıldı; adını ve grubunu doldurmanız yeterli.";
export const AYNI_FREKANS_BASLIGI = "Aynı frekansta yaşayanlar";
export const AYNI_FREKANS_NOTU = "Bu bir tür tanıma değildir; yalnızca frekansı yakın olan arşiv canlıları.";
export const KAYDEDILMIS_OLCUM_BASLIGI = "Kaydedilmiş ölçümle karşılaştır";
export const OLCUM_SECIN_SECENEGI = "Ölçüm seçin…";
export const KIRMIZI_BU_OLCUM_ETIKETI = "Kırmızı: bu ölçüm";
export const KESIKLI_GRI_ETIKETI = "· Kesikli gri:";

export const AVCI_BASLIGI = "Frekans Avcısı";
export const AVCI_ACIKLAMASI = "Sesi dinleyin, canlıyı ya da bölgesini tahmin edin. Kulak + hafıza çalışır.";
export const AVCI_SORU_YOK_NOTU = "Kaydı ve görseli olan yeterli canlı bulunamadığı için soru üretilemiyor.";
export const DOGRU_ETIKETI = "Doğru";
export const YANLIS_ETIKETI = "Yanlış";
export const SERI_ETIKETI = "Seri";
export const EN_IYI_SERI_ETIKETI = "En iyi seri";
export const PUANI_SIFIRLA_METNI = "Puanı sıfırla";
export const A_SESINI_CAL_METNI = "A sesini çal";
export const B_SESINI_CAL_METNI = "B sesini çal";
export const DUELLO_A_SESI = "Düello — A sesi";
export const DUELLO_B_SESI = "Düello — B sesi";
export const DURDUR_METNI = "Durdur";
export const DUELLO_SORUSU_METNI = "İki sesi de dinleyin: hangisi daha pes?";
export const DOGRU_UNLEMI_METNI = "Doğru! ";
export const DEGIL_METNI = "Değil. ";
export const SONRAKI_SORU_METNI = "Sonraki soru";

export const PORTRE_ACIKLAMASI = "Çizgilerin sıklığı frekansı izler: tizleştikçe dalgalar sıklaşır. Ses çalarken portre titreşir. ";
export const FOTOGRAF_IKI_NOKTA_ETIKETI = "Fotoğraf:";
export const FREKANS_PORTRESI_SECENEGI = "Frekans portresi";
export const SES_TURU_ETIKETI = "Ses türü";
export const SESI_INDIR_METNI = "Sesi indir";
export const KAYITTA_OLCTUGUMUZ_BASKIN_ETIKETI = "Bu kayıtta ölçtüğümüz baskın frekans:";
export const KAYIT_ETIKETI = "Kayıt:";
export const ARALIGI_ETIKETI = "Aralığı";
export const INSAN_KULAGI_ARALIGI_NOTU = ". Açık yeşil bölüm insan kulağının aralığı.";
export const DUZEYLER_NE_DEMEK_METNI = "Düzeyler ne demek?";
export const HANGI_CANLILARI_ETKILIYOR_BASLIGI = "Hangi canlıları etkiliyor";
export const SES_ETKISI_GOSTERILMEDI_METNI = "Bu sesin başka canlılara etkisi arşivde gösterilmedi.";
export const NASIL_OLUSUYOR_BASLIGI = "Nasıl oluşuyor";
export const SINIFLANDIRMA_KAYITLAR_METNI = "Sınıflandırma ve dünyadan kayıtlar";
export const SIL_METNI = "Sil";
export const VAZGEC_METNI = "Vazgeç";
export const EKLEDIGIM_CANLIYI_SIL_METNI = "Eklediğim bu canlıyı sil";
export const kacKezDinledinizMetni = (sayi: number) => `Bu canlıyı ${sayi} kez dinlediniz.`;
export const canliSilOnayMetni = (ad: string) => `${ad} ve notları silinsin mi?`;

export const YASAM_AGACI_BASLIGI = "Yaşam Ağacı";
export const ADI_KONMUS_ILK = "Adı konmuş";
export const TUR_ACILABILIR_NOTU = "tür açılabilir; bunların";
export const TANESININ_SES_KAYDI_NOTU = "tanesinin ses kaydı var.";
export const AGAC_ACIKLAMASI = "Ağaçtan hayvana, karıncadan bakteriye bilinen her canlıyı buradan açın.";
export const BUTUN_CANLILARDA_ARA_ETIKETI = "Bütün canlılarda ara";
export const TUM_YASAM_METNI = "Tüm yaşam";
export const BELGESELLERI_IZLE_METNI = "Belgeselleri izle";
export const FREKANS_DOSYASINI_AC_METNI = "Frekans dosyasını aç";
export const ALT_DALLAR_BASLIGI = "Alt dallar";
export const BU_DALDA_DINLENEBILENLER_BASLIGI = "Bu dalda sesi dinlenebilenler";
export const FREKANS_YAZANLAR_NOTU = "Yanında frekans yazanlar Frekans Atlası’nda ölçüldü.";
export const enCokGozlenenMetni = (n: number) => `, en çok gözlenen ${n} tanesi`;
export const kayitEtiketi = (sayiMetni: string) => `${sayiMetni} kayıt`;

export const KESIF_YOLUN_BASLIGI = "Keşif yolun";
export const SIRADAKI_ETIKETI = "Sıradaki:";
export const YOL_TAMAMLANDI_METNI = "Yol tamamlandı; artık keşif size kalmış.";
export const TAMAMLANANLAR_ETIKETI = "Tamamlananlar:";
export const DINLEME_PROFILIN_BASLIGI = "Dinleme profilin";
export const HENUZ_DINLEME_YOK_METNI = "Henüz dinleme yok. Bir canlı sesi açın; hangi bölgeyi sevdiğiniz burada biriksin.";
export const BASKIN_BOLGENIZ_ETIKETI = "· baskın bölgeniz";
export const SON_7_GUN_BASLIGI = "Son 7 gün";
export const HENUZ_HAREKET_YOK_METNI = "Henüz hareket yok. Bir ses açın, belgesel izleyin ya da İstasyon’da ölçüm yapın.";
export const EN_COK_DINLEDIGINIZ_ETIKETI = "En çok dinlediğiniz:";
export const DINLEME_KATEGORI_ETIKETI = "Dinleme";
export const BELGESEL_KATEGORI_ETIKETI = "Belgesel";
export const OLCUM_KATEGORI_ETIKETI = "Ölçüm";
export const YENI_CANLI_KATEGORI_ETIKETI = "Yeni canlı";
export const KARSILASTIRMA_KATEGORI_ETIKETI = "Karşılaştırma";
export const SON_DINLEDIKLERIN_BASLIGI = "Son dinlediklerin";
export const BUGUNUN_CANLISI_BASLIGI = "Bugünün canlısı";
export const ACILABILEN_CANLI_TUR_ADI_ETIKETI = "Açılabilen canlı türü adı";
export const ALINAMADI_METNI = "Alınamadı";
export const AGACTAN_KARINCAYA_METNI = "Ağaçtan karıncaya, bakteriden balinaya";
export const gorevSayisiEtiketi = (tamam: number, toplam: number) => `${tamam}/${toplam} görev`;
export const dinlemeSayisiMetni = (sayiMetni: string) => `${sayiMetni} dinleme`;
export const hareketSayisiMetni = (sayiMetni: string) => `${sayiMetni} hareket`;
export const kezSayisiMetni = (sayiMetni: string) => `(${sayiMetni} kez)`;
export const sesiniCalEtiketi = (ad: string) => `${ad} sesini çal`;
export const tanesininSesKaydiVarMetni = (sayiMetni: string) => `${sayiMetni} tanesinin ses kaydı var`;

export const ATLAS_BASLIGI = "Frekans Atlası";
export const ATLAS_ACIKLAMASI_ILK = "Bir grup seçin; sistem sesli türlerin kayıtlarını tek tek indirip ölçer ve atlasa yazar.";
export const ATLAS_STATIK_NOTU = "Statik sürümde kayıtlar sunucuda değil, bu cihazda saklanır; ölçüm yalnızca bu sekme açıkken sürer.";
export const ATLAS_SUNUCU_NOTU = "Atlas herkes için saklanır. Pencere açık kaldıkça sürer: tür başına birkaç saniye, günde en çok 4.000 tür.";
export const DURAKLAT_METNI = "Duraklat";
export const ISLEMEYI_BASLAT_METNI = "İşlemeyi başlat";
export const TUR_OLCULDU_METNI = "tür ölçüldü ·";
export const TUR_INCELENDI_METNI = "tür incelendi";
export const ATLAS_YUKLENIYOR_METNI = "Atlas yükleniyor…";
export const ATLAS_BOS_NOTU = "Atlas henüz boş. “İşlemeyi başlat” ile ilk ölçümleri üretin.";
export const ATLAS_DIPNOT_ILK = "Değerler tek bir gönüllü kaydından otomatik ölçülür ve yayımlanmış tür değeri değildir: kayıtta başka bir canlı baskınsa yanlış çıkabilir. Sesi uğultudan ayrışmayan türler ve";
export const TARAYICININ_METNI = "tarayıcının";
export const SUNUCUNUN_METNI = "sunucunun";
export const ACAMADIGI_KAYITLAR_NOTU = "açamadığı (ör. M4A) kayıtlar haritaya alınmaz.";
export const SES_COZUMLENIYOR_METNI = "Ses çözümleniyor…";
export const SES_COZULEMEDI_METNI = "Bu ses bu tarayıcıda çözümlenemedi.";
export const FREKANS_KODU_ILK = "Frekans kodu: soldan sağa zaman, aşağıdan yukarı";
export const DUYULAN_METNI = "duyulan";
export const GERCEK_METNI = "gerçek";
export const FREKANS_KODU_SON = "frekans. Koyu yerler gür.";
export const ISLETIM_SLOGANI = "Canlıların frekans işletim sistemi";
export const ATLAMAK_ICIN_TIKLAYIN_METNI = "Atlamak için tıklayın";
export const CALISIYOR_METNI = "çalışıyor…";
export const hataMetni = (sayi: number) => ` · ${sayi} hata`;
export const kaydiniCalEtiketi = (ad: string) => `${ad} kaydını çal`;
export const dahaFazlaGosterMetni = (sayiMetni: string) => `Daha fazla göster (${sayiMetni})`;

export const KORUMA_DURUMU_ETIKETI = "Koruma durumu:";
export const FOTO_LISANS_NOTU = "Fotoğrafın lisansı değiştirmeye izin vermediği için portre çizilmedi. ";
export const FREKANS_PORTRESI_NOTU = "Frekans portresi: dalga sıklığı aşağıdaki değere göre. ";
export const PORTRE_NOTR_NOTU = "Frekans henüz bilinmediği için portre nötr çizildi. ";
export const DUNYADAN_KAYITLAR_BASLIGI = "Dünyadan kayıtlar";
export const BITKI_MANTAR_NOTU = "Bitki ve mantar gözlemlerine eklenen kayıtlar çoğunlukla ortam sesidir; canlının kendi sesi olduğu doğrulanmadı. Frekans kodu olarak sayılmıyor.";
export const OLCUMLERI_INDIR_CSV_METNI = "Ölçümleri indir (CSV)";
export const TONU_CAL_METNI = "Tonu çal";
export const DUVAR_YAP_METNI = "Duvar yap";
export const AC_METNI = "Aç";
export const KLASOR_NOTU = "Bu klasörler bu tarayıcıya bağlıdır; başka cihazda görünmez.";
export const NOTLARIM_BASLIGI = "Notlarım";
export const KAYNAKLAR_ARASTIRMALAR_BASLIGI = "Kaynaklar ve araştırmalar";
export const SES_YAYINI_YOK_NOTU = "Europe PMC’de bu ad için ses yayını bulunamadı. Google Scholar’ı deneyin.";
export const YAKIN_CANLILAR_BASLIGI = "Yakın frekanslı canlılar";
export const YAKIN_CANLILAR_NOTU = "Zirve frekansı bu canlıya en yakın arşiv canlıları; adlarını tıklayarak dosyalarına geçin.";
export const gozlemMetni = (sayiMetni: string) => `${sayiMetni} gözlem`;

export const HAYVAN_DILI_BASLIGI = "Hayvan Dili";
export const HAYVAN_DILI_ACIKLAMA_ILK = "Konuşmanızı bir hayvanın frekans aralığına taşıyın, hayvanınızın sesini dinleyip olası anlamını yorumsal olarak öğrenin.";
export const HAYVAN_DILI_ACIKLAMA_ORTA = "Buradaki yorumlar perde ve ritim kalıplarına dayanan";
export const EGITSEL_CIKARIMLAR_METNI = "eğitsel çıkarımlardır";
export const HAYVAN_DILI_ACIKLAMA_SON = "; gerçek bir çeviri ya da veteriner tanısı değildir.";
export const HAYVANLAR_KELIMELER_METNI = "Hayvanlar kelimelerinizi anlamaz — perde hareketiniz ve sesinizin duygusu onlara ulaşır.";
export const SU_AN_ETIKETI = "Şu an:";
export const SES_YOK_METNI = "ses yok";
export const HAYVAN_DINLENIYOR_METNI = "Hayvan dinleniyor…";
export const SURE_ETIKETI = "· süre";
export const SN_ETIKETI = "sn";
export const DARBE_ETIKETI = "· darbe";
export const PERDE_YONU_ETIKETI = "· perde yönü";
export const SESLI_ORAN_ETIKETI = "· sesli oran %";
export const KALIP_UYGUNLUGU_ETIKETI = "kalıp uygunluğu ~%";
export const DOGRU_UNLEM_METNI = "Doğru!";
export const BASKIN_PERDE_PARENTEZ_ETIKETI = "(baskın perde ~";
export const KAPALI_SECENEGI = "Kapalı";
export const RADYO_UYKU_NOTU = "Süre dolunca ses durur. Zamanlayıcı bu pencere açıkken işler.";
export const MIKROFON_HATA_METNI = "Mikrofona erişilemedi. Tarayıcıda izin verin; önizleme penceresi izin vermiyorsa uygulamayı yeni sekmede açın ya da “Ses dosyası”nı kullanın.";
export const DUVAR_KAYDEDILEMEDI_METNI = "Duvar kağıdı kaydedilemedi; tarayıcı deposu dolu olabilir.";
export const ISTASYON_NOT_ILK = "Ses cihazınızdan çıkmaz; yalnızca kaydettiğiniz ölçüm saklanır (statik sürümde bu cihazda). Sıradan mikrofonlar yaklaşık";
export const DUYAMAZ_NOTU = "üstünü duyamaz: yarasa ve bitki ultrasesi için özel mikrofon gerekir.";
export const SINIFINDAN_ETIKETI = "Sınıfından:";
export const FREKANSI_ISLENMIS_BASLIGI = "Frekansı işlenmiş canlılar";
export const DUNYADAKI_BUTUN_BASLIGI = "Dünyadaki bütün canlılarda";
export const EN_AZ_IKI_HARF_METNI = "En az iki harf yazın.";
export const KURESEL_TARAMA_METNI = "Küresel veri tabanları taranıyor…";
export const SON_KULLANILANLAR_BASLIGI = "Son kullanılanlar";
export const DUELLO_A_ETIKETI = "A:";
export const DUELLO_B_ETIKETI = "· B:";
export const DAHA_PES_OLAN_ETIKETI = "Daha pes olan:";
export const BU_SES_ETIKETI = "Bu ses";
export const ZIRVESI_ETIKETI = "— zirvesi";
export const BOLGESINDE_ETIKETI = "bölgesinde.";
export const yanitMetni = (hayvan: string) => `Yanıt ${hayvan} olacaktı.`;
export const tumuMetni = (sayi: number) => `Tümü (${sayi})`;
export const katalogdaYokMetni = (sorgu: string) => `“${sorgu}” katalogda yok.`;
export const videoArsivindeBasligi = (sorgu: string) => `Video arşivlerinde “${sorgu}”`;
export const adiylaBulunamadiMetni = (sorgu: string) => `“${sorgu}” adıyla bir canlı bulunamadı. Latince adını da deneyin.`;
export const KALAN_ETIKETI = "Kalan:";
export const CEVRESINDE_YASAYANLAR_METNI = "çevresinde yaşayanlar";

export const SES_KAYDI_YOK_NOTU = "Bu canlı için açık lisanslı ses kaydı bulunamadı. Dinleme İstasyonu ile siz kaydedip ölçebilirsiniz.";
export const TURKCE_SES_MOTORU_YOK_NOTU = "Bu tarayıcıda Türkçe ses motoru yok. Altyazı Türkçe gösteriliyor; ses için Windows’ta “Türkçe (Türkiye)” konuşma sesi ekleyin ya da Chrome/Edge kullanın.";
export const DINLE_METNI = "Dinle";
export const HESABINIZ_NOTU = "Notlarınız, favorileriniz ve ölçümleriniz hesabınızla birlikte saklanır; başka cihazdan da giriş yapabilirsiniz.";
export const ISTASYON_ACIKLAMA_METNI = "Yanınızdaki canlıyı mikrofonla dinleyin ya da bir ses dosyası açın; frekansını ölçüp defterinize kaydedin.";
export const ISTASYON_DOSYA_NOTU = "Dosya yüklenmez, tarayıcınızda çözümlenir. Ultrases kayıtları tarayıcı tarafından 44,1 kHz’e indirildiği için 22 kHz üstü görünmez.";
export const KARSILASTIRMA_NOTU = "İki eğri de kendi zirvesine ölçeklenir; şekillerin benzemesi aynı ses düzenine işaret eder. Noktalar zirve frekansını gösterir.";
export const VIDEO_HAK_NOTU = "Videolar kendi platformlarının oynatıcısında oynar; hakları yükleyenlerine aittir ve sahibi kaldırırsa oynamaz. Dailymotion ve YouTube reklam gösterebilir.";
export const KAYNAK_EKLENMEDI_METNI = "Kaynak eklenmedi.";
export const TAHMIN_NOTU = "Uygulama bir hayvan sesi çalar; hangi hayvan olduğunu tahmin edin. Sonra aynı sesi kendi sesinizle taklit edip perdenizi ölçtürün.";
export const HAYVAN_PET_NOTU_ILK = "Hayvanınızın sesini mikrofona doğrultun ve";
export const BES_SANIYE_DINLEYIN_METNI = "5 saniye dinleyin";
export const PET_HAYVAN_NOTU_SON = ". Uygulama perdeyi, süreyi ve darbeleri ölçüp kalıbı yorumlar: mırlama, havlama, miyav, hırlama, ötüş… Yorumlar olasılıksaldır; bakımı, beden dilini ve bağlamı da gözetin.";
export const FAVORILER_BASLIGI = "Favoriler";
export const ACILIYOR_METNI = "Açılıyor…";
export const OTURUM_KAPATILIYOR_METNI = "Oturum kapatılıyor…";
export const SES_DURDU_METNI = "Ses durdu.";
export const PENCERELER_DIZILDI_METNI = "Açık pencereler dizildi.";
export const TON_KULLANIM_METNI = "Kullanım: ton <1 – 1300000>";
export const NUMARADA_SONUC_YOK_METNI = "Bu numarada sonuç yok.";
export const SONUC_YOK_METNI = "Sonuç yok.";
export const ARAMA_YAPILAMADI_METNI = "Arama yapılamadı.";
export const dakikaMetni = (dk: number) => `${dk} dk`;
export const ALINAMADI_NOKTALI_METNI = "Alınamadı.";

export const HARITA_BAGLANTISI_KOPYALANDI_METNI = "Harita bağlantısı kopyalandı.";
export const HATIRLATMA_ACILDI_METNI = "Hatırlatma açıldı: her gün günün canlısı için bir bildirim göreceksiniz.";
export const TARAYICI_BILDIRIM_YOK_METNI = "Bu tarayıcı bildirim desteklemiyor.";
export const BILDIRIM_IZNI_VERILMEDI_METNI = "Bildirim izni verilmedi; hatırlatma açılmadı.";
export const DUVAR_KAGIDI_SPEKTRUM_OLDU_METNI = "Duvar kağıdınız bu spektrum oldu.";
export const VIDEO_LISTEDEN_CIKARILDI_METNI = "Video listenizden çıkarıldı.";
export const SES_ACILAMADI_METNI = "Ses açılamadı. Bağlantınızı kontrol edip yeniden deneyin.";
export const SON_DINLEME_YOK_METNI = "Henüz dinlediğiniz bir canlı yok; son dinleme bulunamadı.";
export const BUGUNUN_CANLISI_BULUNAMADI_METNI = "Bugünün canlısı bulunamadı.";
export const SES_DURDURULDU_METNI = "Ses durduruldu.";
export const spektrumDuvarMetni = (etiket: string) => `“${etiket}” spektrumu duvar kağıdınız oldu.`;
export const sinifaEklendiMetni = (sinif: string) => `“${sinif}” sınıfına eklendi.`;
export const aciliyorDuyurusu = (ses: string, ad: string) => `“${ses}” — ${ad} açılıyor.`;
export const yenidenCaliniyorDuyurusu = (ses: string, ad: string) => `“${ses}” — ${ad} yeniden çalınıyor.`;
export const rastgeleSecimDuyurusu = (ses: string, ad: string) => `“${ses}” — Rastgele seçim: ${ad}.`;
export const bugununCanlisiDuyurusu = (ses: string, ad: string) => `“${ses}” — Bugünün canlısı: ${ad}.`;
export const belgeselAciliyorDuyurusu = (ses: string) => `“${ses}” — Belgesel açılıyor.`;
export const anlasilamadiDuyurusu = (ses: string) => `“${ses}” anlaşılamadı. Bir canlı adı ya da uygulama söyleyin.`;

export const ARSIV_ISLENMIS_DEGER_ETIKETI = "Arşivde işlenmiş değer";
export const KAYIT_OLCUM_NOTU = "Kayıtta uğultudan ayrışan baskın ses. Başka bir canlı karışmış olabilir; yayımlanmış tür değeri değildir.";
export const KAYNAK_ETIKETI = "Kaynak";
export const MIKROFON_SECENEGI = "Mikrofon";
export const SES_DOSYASI_SECENEGI = "Ses dosyası";
export const COZUMLENIYOR_METNI = "Çözümleniyor…";
export const DAL_YUKLENIYOR_METNI = "Dal yükleniyor…";
export const BOLUM_ETIKETI = "Bölüm";
export const SESINIZ_KAYDEDILIYOR_METNI = "Sesiniz kaydediliyor…";
export const tekKayitOlcuMetni = (credit: string, license: string) => `Tek bir kayıttan otomatik ölçüldü (${credit}, ${license}). Başka bir canlı karışmış olabilir; yayımlanmış tür değeri değildir.`;
export const GUNLUK_HEDEF_ETIKETI = "Günlük dinleme hedefi";
export const GUNLUK_HEDEF_ACIKLAMASI = "Her gün kaç canlı sesi dinlemek istediğinizi seçin; ilerlemeniz masaüstündeki kartta görünür. Kapalı seçerseniz kart gizlenir.";
export const GUNLUK_HEDEF_ILERLEMESI_ETIKETI = "Günlük hedef ilerlemesi";
export const gunlukHedefSecenegi = (n: number) => (n === 0 ? KAPALI_SECENEGI : `${n} dinleme`);
export const gunlukHedefDurumu = (bugun: number, hedef: number) => (bugun >= hedef ? `Hedef tamam — bugün ${bugun} dinleme yaptınız.` : `Bugün ${bugun}/${hedef} dinleme`);
export const gunlukHedefOrani = (bugun: number, hedef: number) => (hedef <= 0 ? 0 : Math.min(1, Math.max(0, bugun / hedef)));

export const PAYLASIM_KARTI_INDIR_METNI = "Paylaşım kartı indir";
export const KART_URETILIYOR_METNI = "Kart hazırlanıyor…";
export const KART_ZIRVE_ETIKETI = "Zirve frekansı:";
export const SITE_KOKU_METNI = "cehennemgibiyim.github.io/TiniOS";
export const BELGESELLER_BASLIGI = "Belgeseller";
export const DINLET_ETIKETI = "Dinlet:";
export const PERDESINDE_SESINIZ_METNI = "perdesinde sesiniz";
export const hazirDinleMetni = (cagri: string) => `Hazır ${cagri} dinle`;
