import { F_MAX, F_MIN, fmt, toPos, zoneOf } from "./freq";

/** Arşiv haritası: her canlının logaritmik frekans cetvelindeki yüzde konumu. */

export type HaritaNoktasi = { slug: string; yuzde: number };

/** İnsan kulağının kabaca duyduğu aralık; hazır düğmenin değeri. */
export const INSAN_KULAGI_ARALIGI: [number, number] = [20, 20000];

export function aralikAyni(a: readonly [number, number] | null, b: readonly [number, number] | null): boolean {
  return !!a && !!b && a[0] === b[0] && a[1] === b[1];
}

export type HazirAralik = { anahtar: string; ad: string; aralik: [number, number] };

/** Tek dokunuşla seçilen hazır aralıklar; bağlantıda kısa adlarıyla taşınır. */
export const HAZIR_ARALIKLAR: HazirAralik[] = [
  { anahtar: "insan", ad: "İnsan kulağı", aralik: INSAN_KULAGI_ARALIGI },
  { anahtar: "infra", ad: "İnfrases", aralik: [F_MIN, 20] },
  { anahtar: "ultra", ad: "Ultrases", aralik: [20000, F_MAX] },
];

export function hazirAralikAnahtari(aralik: readonly [number, number] | null): string | null {
  return HAZIR_ARALIKLAR.find((h) => aralikAyni(aralik, h.aralik))?.anahtar ?? null;
}

export function hazirAralik(anahtar: string | null | undefined): [number, number] | null {
  const h = HAZIR_ARALIKLAR.find((x) => x.anahtar === anahtar);
  return h ? [...h.aralik] as [number, number] : null;
}

/** Verilen Hz değerinin bandına düşen canlıların sayısı. */
export function bantSayisi(canlilar: readonly { peak: number }[], hz: number): number {
  if (!Number.isFinite(hz) || hz <= 0) return 0;
  const bant = zoneOf(hz);
  return canlilar.filter((o) => Number.isFinite(o.peak) && o.peak > 0 && zoneOf(o.peak) === bant).length;
}

/** Verilen aralığın içine düşen canlıların sayısı. */
export function aralikSayisi(canlilar: readonly { peak: number }[], aralik: readonly [number, number] | null): number {
  if (!aralik) return 0;
  const [a, b] = aralik;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return 0;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return canlilar.filter((o) => Number.isFinite(o.peak) && o.peak > 0 && o.peak >= lo && o.peak <= hi).length;
}

/** Zirve, seçili frekans aralığındaysa (ya da aralık yoksa) true. */
export function aralikIci(peak: number, aralik: readonly [number, number] | null): boolean {
  return !aralik || (peak >= aralik[0] && peak <= aralik[1]);
}

const sayiMetni = (n: number) => String(Math.round(n * 1000) / 1000);

/** Seçili aralığın paylaşılabilir adres değeri ("20-20000" gibi); geçersizse null. */
/** Aralığın geçerli ve sıralı iki ucunu döndürür; geçersizde null (aralık metinlerinin ortak çekirdeği). */
function aralikUclari(aralik: readonly [number, number]): [number, number] | null {
  const [a, b] = aralik;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null;
  return a <= b ? [a, b] : [b, a];
}

export function aralikMetni(aralik: readonly [number, number] | null): string | null {
  if (!aralik) return null;
  const uclar = aralikUclari(aralik);
  if (!uclar) return null;
  return `${sayiMetni(uclar[0])}-${sayiMetni(uclar[1])}`;
}

/** Adres değerinden aralığı çözer; bozuk değerde null döner. */
export function aralikAyristir(metin: string | null | undefined): [number, number] | null {
  if (!metin) return null;
  const m = /^(\d+(?:[.,]\d+)?)-(\d+(?:[.,]\d+)?)$/.exec(metin.trim());
  if (!m) return null;
  const a = Number(m[1].replace(",", "."));
  const b = Number(m[2].replace(",", "."));
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null;
  return a <= b ? [a, b] : [b, a];
}

/** Sayı yazma alanları için aralığın Hz metni (cetvelle kıstırılmış). */
export function aralikSayiMetni(n: number): string {
  return Number.isFinite(n) ? sayiMetni(Math.max(F_MIN, Math.min(F_MAX, n))) : "";
}

/** Yazılan değeri çözer ("20", "1,5", "20k", "20 khz", "2M"); geçersizde null. */
export function aralikDegeri(metin: string): number | null {
  const m = /^([0-9]+(?:[.,][0-9]*)?|[.,][0-9]+)([a-zA-Z]*)$/.exec(metin.trim().replace(/\s+/g, ""));
  if (!m) return null;
  const birim = m[2].toLowerCase();
  const carpan = birim === "" || birim === "hz" ? 1 : birim === "k" || birim === "khz" ? 1000 : birim === "m" || birim === "mhz" ? 1000000 : 0;
  if (!carpan) return null;
  const v = Number(m[1].replace(",", ".")) * carpan;
  return Number.isFinite(v) && v > 0 ? v : null;
}

/** Aralığı logaritmik merkez çevresinde ölçekler; cetvel sınırlarına kıstırır. */
export function aralikOlcekle(aralik: readonly [number, number] | null, carpan: number): [number, number] | null {
  if (!aralik) return null;
  const [a, b] = aralik;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null;
  let [lo, hi] = a <= b ? [a, b] : [b, a];
  lo = Math.max(F_MIN, Math.min(F_MAX, lo));
  hi = Math.max(F_MIN, Math.min(F_MAX, hi));
  if (hi < lo) hi = lo;
  if (!Number.isFinite(carpan) || carpan <= 0) return [lo, hi];
  const merkez = Math.sqrt(lo * hi);
  let yari = Math.log(hi / lo) / 2;
  if (yari === 0) yari = carpan > 1 ? Math.log(1.5) : 0;
  const yeniYari = Math.max(0, yari * carpan);
  const yeniLo = Math.max(F_MIN, merkez * Math.exp(-yeniYari));
  const yeniHi = Math.min(F_MAX, merkez * Math.exp(yeniYari));
  return yeniHi < yeniLo ? [yeniLo, yeniLo] : [yeniLo, yeniHi];
}

/** Aralığı merkez çevresinde daraltır (sürükleyemeyenler için klavye yolu). */
export function aralikDaralt(aralik: readonly [number, number] | null): [number, number] | null {
  return aralikOlcekle(aralik, 0.8);
}

/** Aralığı merkez çevresinde genişletir. */
export function aralikGenislet(aralik: readonly [number, number] | null): [number, number] | null {
  return aralikOlcekle(aralik, 1.25);
}

/** Tek kenarı çarparak kaydırır (sol: alt sınır, sağ: üst sınır); diğer kenarı ve cetveli aşamaz. */
export function aralikKenari(aralik: readonly [number, number] | null, kenar: "sol" | "sag", carpan: number): [number, number] | null {
  if (!aralik) return null;
  const [a, b] = aralik;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null;
  let [lo, hi] = a <= b ? [a, b] : [b, a];
  lo = Math.max(F_MIN, Math.min(F_MAX, lo));
  hi = Math.max(F_MIN, Math.min(F_MAX, hi));
  if (hi < lo) hi = lo;
  if (!Number.isFinite(carpan) || carpan <= 0) return [lo, hi];
  if (kenar === "sol") lo = Math.max(F_MIN, Math.min(hi, lo * carpan));
  else hi = Math.min(F_MAX, Math.max(lo, hi * carpan));
  return [lo, hi];
}

export const aralikSoluGenislet = (aralik: readonly [number, number] | null) => aralikKenari(aralik, "sol", 0.8);
export const aralikSoluDaralt = (aralik: readonly [number, number] | null) => aralikKenari(aralik, "sol", 1.25);
export const aralikSagiDaralt = (aralik: readonly [number, number] | null) => aralikKenari(aralik, "sag", 0.8);
export const aralikSagiGenislet = (aralik: readonly [number, number] | null) => aralikKenari(aralik, "sag", 1.25);

export function haritaKonumlari(canlilar: readonly { slug: string; peak: number }[]): HaritaNoktasi[] {
  return canlilar
    .filter((o) => Number.isFinite(o.peak) && o.peak > 0)
    .map((o) => ({ slug: o.slug, yuzde: +(toPos(o.peak) * 100).toFixed(2) }))
    .sort((a, b) => a.yuzde - b.yuzde);
}

/** Alt ve üst bant etiketlerinden tek bant adı kurar; iki uç aynı bant ise tek ad döner. */
export function bantAralikAdi(alt: string, ust: string): string {
  return alt === ust ? alt : `${alt} – ${ust}`;
}

/** Duyuru başlığını kurar: hazır ad varsa bant adıyla birleştirir (aynıysa tekrarlamaz), yoksa "Frekans". */
export function aralikBasligi(hazirAd: string | null, bantAdi: string): string {
  if (!hazirAd) return "Frekans";
  return bantAdi && bantAdi !== hazirAd ? `${hazirAd} (${bantAdi})` : hazirAd;
}

/** Aralığı Hz izine çevirir: "20 Hz – 20 kHz"; uçlar ortak çekirdekten sıralı gelir, geçersizde olduğu gibi yazar. */
function aralikHzIzi(aralik: readonly [number, number]): string {
  const uclar = aralikUclari(aralik) ?? aralik;
  return `${fmt(uclar[0])} – ${fmt(uclar[1])}`;
}

/** Seçim duyurusu metni: başlık, Hz aralığı, bant son eki (hazırda boş), canlı sayısı ve oran. */
export function aralikSecildiMetni(baslik: string, aralik: readonly [number, number], sonEk: string, canliSayisi: number, yuzde: number): string {
  return `${baslik} aralığı seçildi: ${aralikHzIzi(aralik)}${sonEk}, ${canliSayisi} canlı, %${yuzde}.`;
}

/** Temizleme duyurusu metni; önceki aralık yoksa genel bildirim, varsa başlık + Hz aralığı + bant son eki. */
export function aralikTemizlendiMetni(baslik: string | null, aralik: readonly [number, number] | null, sonEk: string): string {
  if (!baslik || !aralik) return "Frekans aralığı temizlendi.";
  return `${baslik} aralığı temizlendi (${aralikHzIzi(aralik)}${sonEk}).`;
}

/** Özet rozeti metni: canlı sayısı, oran ve Hz aralığı. */
export function ozetRozetMetni(aralik: readonly [number, number], canliSayisi: number, yuzde: number): string {
  return `${canliSayisi} canlı · %${yuzde} · ${aralikHzIzi(aralik)}`;
}

/** Seçili aralık çipinin görünen metni: hazırda adıyla, değilse Hz aralığıyla; sonda ×. */
export function cipMetni(hazirAd: string | null, aralik: readonly [number, number], canliSayisi: number, yuzde: number): string {
  return hazirAd ? `${hazirAd} · %${yuzde} · ${canliSayisi} canlı ×` : `${aralikHzIzi(aralik)} · %${yuzde} · ${canliSayisi} canlı ×`;
}

/** Çipin temizleme etiketi (aria-label): başlık + aralık + sayı + oran. */
export function cipEtiketi(hazirAd: string | null, aralik: readonly [number, number], canliSayisi: number, yuzde: number): string {
  return `${hazirAd ?? "Frekans"} aralığını temizle (${aralikHzIzi(aralik)}, ${canliSayisi} canlı, %${yuzde})`;
}

/** Çipin ipucu (title): aralık, sayı ve oran. */
export function cipBasligi(aralik: readonly [number, number], canliSayisi: number, yuzde: number): string {
  return `${aralikHzIzi(aralik)} · ${canliSayisi} canlı · %${yuzde}`;
}

/** Hazır aralık düğmesinin seçim etiketi (aria-label). */
export function hazirDugmeEtiketi(ad: string, aralik: readonly [number, number]): string {
  return `${ad} aralığını seç (${aralikHzIzi(aralik)})`;
}

/** Hazır aralık düğmesinin ipucu (title). */
export function hazirDugmeBasligi(ad: string, aralik: readonly [number, number]): string {
  return `${ad}: ${aralikHzIzi(aralik)}`;
}

/** Aralık içi canlının toplamdaki oranını yüzde olarak verir; toplam yoksa 0. */
export function aralikOrani(iceride: number, toplam: number): number {
  return toplam > 0 ? Math.round((iceride / toplam) * 100) : 0;
}

/** Aralık ayarlama düğmelerinin hedefi: aralığın tamamı ya da bir kenarı. */
export type AyarHedef = "aralik" | "sol" | "sag";

/** Aralık ayarlama düğmelerinin etiketi (aria-label): hedef + yön. */
export function ayarDugmeEtiketi(hedef: AyarHedef, yon: "daralt" | "genislet"): string {
  const durum = yon === "daralt" ? "daralt" : "genişlet";
  return hedef === "aralik" ? `Frekans aralığını ${durum}` : `Frekans aralığının ${hedef === "sol" ? "sol" : "sağ"} kenarını ${durum}`;
}

/** İlk açılıştaki sürükleme ipucunun metni (tek kaynaktan). */
export const HARITA_SURUKLE_IPUCU_METNI = "Sürükleyerek frekans aralığı seçin";

/** Hz alanlarının ipucu metni: alt/üst bant adları ve aralıktaki canlı sayısı. */
export function hzIpucuMetni(altBand: string, ustBand: string, canliSayisi: number): string {
  return `Alt bandı: ${altBand} · Üst bandı: ${ustBand} · Aralıkta ${canliSayisi} canlı`;
}

/** Bant süzgeci ipucu metni: bant adı ve o bantta kaç canlı olduğu. */
export function bantIpucuMetni(bantAdi: string, canliSayisi: number): string {
  return `${bantAdi} bandında ${canliSayisi} canlı`;
}

/** Hz giriş alanının etiketi (aria-label). */
export function sinirGirdiEtiketi(kenar: "lo" | "hi"): string {
  return kenar === "lo" ? "Aralık alt sınırı (Hz)" : "Aralık üst sınırı (Hz)";
}

/** "Bağlantıyı kopyala" düğmesinin metni (tek kaynaktan). */
export const BAGLANTI_KOPYALA_METNI = "Bağlantıyı kopyala";

/** "Haritada göster" düğmesinin görünen metni; Arşiv, canlı dosyası ve masaüstü aynı metni kullanır. */
export const HARITADA_GOSTER_METNI = "Haritada göster";

/** Çipten "Haritada göster" düğmesinin etiketi (aria-label). */
export const HARITADA_GOSTER_ETIKETI = "Seçili aralığı haritada göster";

/** Canlıya özgü "Haritada göster" etiketi (aria-label): "{ad} canlısını haritada göster". */
export function canliHaritaEtiketi(ad: string): string {
  return `${ad} canlısını haritada göster`;
}

/** Özet rozetini kapat düğmesinin etiketi (aria-label). */
export const OZET_KAPAT_ETIKETI = "Özeti kapat (Esc)";

/** Özet rozetini kapat düğmesinin ipucu (title). */
export const OZET_KAPAT_BASLIGI = "Kapat (Esc)";

/** Sürükleme ipucunu kapat düğmesinin etiketi (aria-label). */
export const SURUKLEME_IPUCU_KAPAT_ETIKETI = "Sürükleme ipucunu kapat";

/** Sürükleme ipucunu kapat düğmesinin ipucu (title). */
export const SURUKLEME_IPUCU_KAPAT_BASLIGI = "İpucunu kapat";

/** Aralık ayarlama düğmesinin görünen metni (etiket yardımcısının eşi). */
export function ayarDugmeMetni(hedef: AyarHedef, yon: "daralt" | "genislet"): string {
  if (hedef === "aralik") return yon === "daralt" ? "Daralt" : "Genişlet";
  const kenar = hedef === "sol" ? "Solu" : "Sağı";
  return `${kenar} ${yon === "daralt" ? "daralt" : "genişlet"}`;
}

/** Harita aç/kapat düğmesinin görünen metni. */
export const HARITA_DUGME_METNI = "Frekans haritası";

/** Harita alanının grup etiketi (role="group" aria-label). */
export const HARITA_GRUP_ETIKETI = "Frekans haritası: noktalar canlılara karşılık gelir; tıklayınca dosyası açılır, sürükleyince frekans aralığı seçilir";

/** Bant ızgara düğmesinin etiketi (aria-label): "{ad} bandına göre süz ({n} canlı)". */
export function bantIzgarasiEtiketi(bantAdi: string, canliSayisi: number): string {
  return `${bantAdi} bandına göre süz (${canliSayisi} canlı)`;
}

/** Bant ızgara düğmesinin ipucu (title): "{ad} — {ipucu} ({n} canlı)". */
export function bantIzgarasiBasligi(bantAdi: string, ipucu: string, canliSayisi: number): string {
  return `${bantAdi} — ${ipucu.toLocaleLowerCase("tr")} (${canliSayisi} canlı)`;
}

/** Bant seçim metni: "{ad} ({n} canlı)" (seçim listesi seçenekleri ve bant etiketi aynı deseni kullanır). */
export function bantSecimMetni(bantAdi: string, canliSayisi: number): string {
  return `${bantAdi} (${canliSayisi} canlı)`;
}

/** Bant seçim kutusunun etiketi (aria-label). */
export const BANT_SECIM_ETIKETI = "Frekans bandı";

/** Bant seçim kutusunun "tümü" seçeneğinin metni. */
export const BANT_SECIM_TUM_METNI = "Tüm bantlar";

/** "Yalnızca favoriler" seçim kutusunun etiketi. */
export const YALNIZCA_FAVORILER_METNI = "Yalnızca favoriler";

/** "Hazırda bandı da seç" seçim kutusunun etiketi. */
export const HAZIRDA_BANDI_SEC_METNI = "Hazırda bandı da seç";

/** Arama alanının etiketi (placeholder ve aria-label aynı metni kullanır). */
export const ARA_ETIKETI = "Canlı ara";

/** Grup seçim kutusunun etiketi (aria-label). */
export const GRUP_ETIKETI = "Grup";

/** Grup seçim kutusunun "tümü" seçeneğinin metni. */
export const GRUP_TUM_METNI = "Tüm gruplar";

/** Sıralama seçim kutusunun etiketi (görünen etiket ve aria-label aynı metni kullanır). */
export const SIRALAMA_ETIKETI = "Sıralama";

/** Sıralama seçenekleri: adres değeri ve görünen metni tek listeden gelir. */
export const SIRALAMA_SECENEKLERI: { deger: string; metin: string }[] = [
  { deger: "frekans", metin: "Frekansa göre" },
  { deger: "isim", metin: "İsme göre" },
  { deger: "dinleme", metin: "En çok dinlediğim" },
];

/** Harita noktasının etiketi (aria-label): "{ad} ({özet}) seç", aralık dışındaysa belirtir. Noktaya tıklamak dosyayı açmaz; noktayı seçip vurgular. */
export function noktaEtiketi(ad: string, ozet: string, disarida: boolean): string {
  return `${ad} (${ozet})${disarida ? " — seçili aralığın dışında" : ""} seç`;
}

/** Harita noktasının ipucu (title): günün canlısı öneki ve aralık dışı notuyla. */
export function noktaBasligi(ad: string, ozet: string, bugununCanlisi: boolean, disarida: boolean): string {
  return `${bugununCanlisi ? "Bugünün canlısı: " : ""}${ad} — ${ozet}${disarida ? " · seçili aralığın dışında" : ""}`;
}

/** Liste satırındaki ses düğmesinin etiketi (aria-label): çalıyorsa durdurma, değilse çalma. */
export function sesEtiketi(ad: string, caliyor: boolean): string {
  return caliyor ? `${ad} sesini durdur` : `${ad} sesini çal`;
}

/** Hazır aralık düğmesinin görünümü: seçiliyken dolu bant rengi ve beyaz yazı, değilken açık tint. */
export function hazirDugmeStili(secili: boolean, renk: string, tint: string): { background: string; color: string; borderColor: string } {
  return secili
    ? { background: renk, color: "#fff", borderColor: renk }
    : { background: tint, color: renk, borderColor: renk };
}

/** Harita cetveli işaretleri: Hz değeri ve görünen metni tek listeden gelir. */
export const CETVEL_ISARETLERI: { hz: number; metin: string }[] = [
  { hz: 7, metin: "7 Hz" },
  { hz: 100, metin: "100 Hz" },
  { hz: 1000, metin: "1 kHz" },
  { hz: 20000, metin: "20 kHz" },
  { hz: 100000, metin: "100 kHz" },
  { hz: 1000000, metin: "1 MHz" },
];

/** Liste satırındaki dosya açma düğmesinin etiketi (aria-label). */
export function satirAcEtiketi(ad: string): string {
  return `${ad} dosyasını aç`;
}

/** Dinleme sayacı metni: "×3 dinleme". */
export function dinlemeSayacMetni(sayi: number): string {
  return `×${sayi} dinleme`;
}

/** Boş favori listesi iletisi: favori süzgeci açık ama hiç favori yokken. */
export const BOS_FAVORI_METNI = "Henüz favoriniz yok. Bir canlının sayfasındaki yıldıza basarak ekleyin.";

/** Boş liste iletisi: ölçütlere uyan canlı yokken. */
export const BOS_LISTE_METNI = "Bu ölçütlere uyan canlı yok.";

/** Boş liste iletisini duruma göre seçer. */
export function bosListeMetni(favBos: boolean): string {
  return favBos ? BOS_FAVORI_METNI : BOS_LISTE_METNI;
}

/** Boş liste görünümündeki süzgeç temizleme düğmesinin metni. */
export const SUZGEC_TEMIZLE_METNI = "Süzgeçleri temizle";

/** Boş liste görünümündeki canlı ekleme düğmesinin metni. */
export const CANLI_EKLE_METNI = "Bu canlıyı siz ekleyin";

/** Hz sınır alanının görünen etiketi: "Alt Hz" / "Üst Hz" (girdi etiketi yardımcısının eşi). */
export function sinirMetni(kenar: "lo" | "hi"): string {
  return kenar === "lo" ? "Alt Hz" : "Üst Hz";
}

/** Çip değişim duyurusunun kısa gecikmesi; basılı tutma sırasında canlı bölgeyi boğmaz. */
export const ARALIK_DUYURU_GECIKMESI_MS = 350;

/** Nokta seçimi duyurusu (canlı bölge): nokta etiketi + nokta. */
export function noktaSecimDuyurusu(ad: string, ozet: string, disarida: boolean): string {
  return `${noktaEtiketi(ad, ozet, disarida)}.`;
}

/** Harita noktasının görünüm sınıfı: günün canlısı nabız atar, seçili nokta büyüyüp iğne rengiyle belirir. */
export function noktaSinifi(bugununCanlisi: boolean, secili: boolean): string {
  if (bugununCanlisi) return "size-3.5 animate-pulse ring-needle";
  if (secili) return "size-3.5 ring-needle";
  return "size-2.5 ring-white/70";
}

/** Özet rozetinin kendiliğinden kapanma süresi. */
export const OZET_ROZET_SURESI_MS = 2200;

/** Basılı tutmada adım çarpanını kurar: adımla büyür, en çok 4 katına çıkar. */
export function ayarTekrarCarpani(adim: number): number {
  return Math.min(4, 1 + adim * 0.5);
}

/** Basılı tutmada bir sonraki adımın gecikmesi: adımla kısalır, en az 45 ms bekler. */
export function ayarTekrarGecikmesi(adim: number): number {
  return Math.max(45, 150 * Math.pow(0.85, adim));
}

/** Arama düğmesinin ipucu (title): kısayol bilgisiyle. */
export const ARA_IPUCU_METNI = "Canlı ara (Ctrl+K)";
