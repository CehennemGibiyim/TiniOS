import type { Affected, OrganismInput, Source, SynthEvent, Synth, HumanPath, Signal } from "@/lib/types";
import media from "./media.json";

const doi = (id: string, title: string): Source => ({ title, url: `https://doi.org/${id}` });
const iyi = (who: string, text: string): Affected => ({ who, effect: "fayda", text });
const kotu = (who: string, text: string): Affected => ({ who, effect: "zarar", text });
const bilgi = (who: string, text: string): Affected => ({ who, effect: "bilgi", text });

/** Bir olayı n kez, her seferinde step saniye kaydırarak tekrarlar. */
const rep = (n: number, step: number, e: SynthEvent, start = 0): SynthEvent[] =>
  Array.from({ length: n }, (_, i) => ({ ...e, t: +(start + e.t + i * step).toFixed(4) }));
const syn = (dur: number, shift: number, ev: SynthEvent[], note?: string): Synth => ({ dur, shift, ev, note });

const BUXTON = doi("10.1073/pnas.2013097118", "Buxton 2021, doğal seslerin sağlık etkileri: 36 yayının derlemesi (PNAS)");
const STOBBE = doi("10.1038/s41598-022-20841-0", "Stobbe 2022, kuş sesi kaygıyı azaltıyor (Scientific Reports)");
const KING = doi("10.1016/j.cub.2007.07.038", "King 2007, filler arı sesinden kaçıyor (Current Biology)");
const VEITS = doi("10.1111/ele.13331", "Veits 2019, çiçekler arı sesine nektarla yanıt veriyor (Ecology Letters)");
const KHAIT = doi("10.1016/j.cell.2023.03.009", "Khait 2023, stresli bitkilerin havadaki sesleri (Cell)");
const SELTZER = doi("10.7554/elife.104700", "Seltzer, dişi güveler bitki seslerini dinliyor (eLife)");

/** Bitki ultrases tıkırtıları */
const plantClicks = (times: number[]): SynthEvent[] => times.map((t, i) => ({ t, d: 0.03, f: [52000, 40000], g: 0.6 + (i % 3) * 0.2, n: 0.25, a: 0.001, r: 0.025 }));

type Row = {
  slug: string;
  name: string;
  latin: string;
  group: string;
  habitat: string;
  hz: [number, number, number];
  origin: string;
  purpose: string;
  human: [number, HumanPath, string, string];
  affected: Affected[];
  sources: Source[];
  synth: Synth;
  signal?: Signal;
  band?: boolean;
  basis?: string;
};

const NONE = "Bu arşivde, bu sesin insan sağlığına etkisini gösteren bir çalışmaya dayanak veremiyoruz.";

const rows: Row[] = [
  {
    slug: "mavi-balina", name: "Mavi balina", latin: "Balaenoptera musculus", group: "Memeli", habitat: "Açık okyanus", hz: [10, 16, 40],
    origin: "Gırtlaktan çıkan, 10–20 saniye süren çok derin çağrılar.",
    purpose: "Çok uzak mesafeden haberleşme. Kuzeydoğu Pasifik’te çağrıların perdesi onlarca yıldır düşüyor; nedeni hâlâ bilinmiyor.",
    human: [1, "bilimsel", "Okyanusu dinleme aracı", "Çağrılar, nüfusu gemiye çıkmadan izlemeyi sağlıyor. " + NONE],
    affected: [iyi("Diğer mavi balinalar", "Alçak frekans suda az sönümlenir, uzaktaki bireye ulaşır."), kotu("Mavi balina (gemi gürültüsü)", "Gemi motorları aynı alçak bandı doldurur ve çağrıları örter.")],
    sources: [doi("10.1371/journal.pone.0266469", "Rice 2022, mavi balina çağrılarında frekans düşüşü (PLOS ONE)")],
    synth: syn(7, 8, [{ t: 0.2, d: 5.8, f: [16.8, 16.2, 15.2], h: [0.6, 0.3, 1, 0.2, 0.15], a: 0.8, r: 1.4 }]),
  },
  {
    slug: "uzun-balina", name: "Uzun balina", latin: "Balaenoptera physalus", group: "Memeli", habitat: "Açık okyanus", hz: [15, 20, 30],
    origin: "Yaklaşık 1 saniyelik, 20 Hz çevresinde kısa darbeler.",
    purpose: "Düzenli aralıklı darbeler bir şarkı oluşturur. Antarktika popülasyonunda ana aralık yaklaşık 14 saniye.",
    human: [1, "bilimsel", "Popülasyon kimliği", "Darbe aralığı her popülasyona özgü olduğu için türün izlenmesinde kullanılıyor. " + NONE],
    affected: [iyi("Diğer uzun balinalar", "Darbeler uzaktaki bireylere ulaşan ortak bir çağrıdır.")],
    sources: [doi("10.1371/journal.pone.0264214", "Wood 2022, uzun balina şarkısının özellikleri (PLOS ONE)")],
    synth: syn(6, 8, rep(3, 2, { t: 0.1, d: 1, f: [24, 20, 18], h: [1, 0.3, 0.1], a: 0.15, r: 0.5 }), "Darbeler arası 14 saniye 2 saniyeye kısaltıldı."),
  },
  {
    slug: "kambur-balina", name: "Kambur balina", latin: "Megaptera novaeangliae", group: "Memeli", habitat: "Açık okyanus", hz: [30, 366, 8000],
    origin: "Erkeklerin iniltiden tize uzanan, tekrarlı birimlerden kurduğu şarkı.",
    purpose: "Üreme döneminde şarkı; kalıplar popülasyondan popülasyona kültürel olarak yayılır.",
    human: [1, "dolaylı", "Doğal su sesi olarak dinlendirici olabilir", "Doğal sesler genel olarak stresi azaltıyor. Balina şarkısı özelinde ayrı bir sağlık kanıtı göstermiyoruz."],
    affected: [iyi("Kambur balina dişileri ve erkekleri", "Şarkı üreme alanında bireyler arası etkileşimi düzenler.")],
    sources: [doi("10.1371/journal.pone.0051214", "Stimpert 2012, Antarktika’da kambur balina şarkısı (PLOS ONE)"), BUXTON],
    synth: syn(8, 1, [
      { t: 0.1, d: 1.6, f: [220, 300, 420, 380], h: [1, 0.5, 0.25], a: 0.2, r: 0.4 }, { t: 2, d: 1.1, f: [160, 150], h: [1, 0.7, 0.5, 0.3], am: [18, 0.6], a: 0.1, r: 0.3 },
      { t: 3.5, d: 0.8, f: [420, 900], h: [1, 0.3], a: 0.1, r: 0.2 }, { t: 4.6, d: 0.8, f: [420, 960], h: [1, 0.3], a: 0.1, r: 0.2 }, { t: 5.8, d: 1.8, f: [366, 330, 200], h: [1, 0.5, 0.2], a: 0.2, r: 0.7 },
    ]),
  },
  {
    slug: "kasalot", name: "Kaşalot", latin: "Physeter macrocephalus", group: "Memeli", habitat: "Derin deniz", hz: [2000, 15000, 25000],
    origin: "Dev burundaki ses organından fırlatılan, 0,1 milisaniyelik tıkırtılar. Su altında 236 dB’ye ulaşan kaynak seviyesi ölçüldü.",
    purpose: "Karanlık derinlikte mürekkep balığı aramak; “koda” denen dizilerle aileyi tanımak.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Kaşalot sürüsü", "Kodalar toplumsal grubun kimliğini taşır."), kotu("Mürekkep balıkları", "Tıkırtının yankısı avın yerini ele verir.")],
    sources: [doi("10.1121/1.1586258", "Møhl 2003, kaşalot tıkırtılarının yapısı (JASA)")],
    synth: syn(5, 0.25, rep(9, 0.55, { t: 0.1, d: 0.018, f: [15000, 12000], n: 0.5, a: 0.0005, r: 0.015 }), "Tıkırtılar duyulabilsin diye uzatıldı."),
  },
  {
    slug: "afalina", name: "Afalina (şişe burunlu yunus)", latin: "Tursiops truncatus", group: "Memeli", habitat: "Kıyı ve açık deniz", hz: [2000, 10000, 20000],
    origin: "Burun hava keseleriyle üretilen ıslıklar. Yankıyla yön bulma tıkırtıları ayrıca 100 kHz’in üstüne çıkar.",
    purpose: "Her birey kendine özgü bir “imza ıslığı” taşır; ad gibi çalışır.",
    human: [0, "yok", "“Yunus sesi terapisi” kanıtlanmadı", NONE],
    affected: [iyi("Yavru ve anne yunus", "İmza ıslığı birbirini kaybedenlerin buluşmasını sağlar."), kotu("Yunus (tekne gürültüsü)", "Tekneler yakındayken yunusların ıslık yapısı ve sıklığı değişebiliyor.")],
    sources: [doi("10.7717/peerj.14074", "Afalinaların ıslıkları ve tekne etkisi (PeerJ)")],
    synth: syn(5, 0.25, [{ t: 0.1, d: 0.9, f: [6000, 14000, 9000, 16000], h: [1, 0.15], a: 0.05, r: 0.1 }, { t: 1.3, d: 0.9, f: [6000, 14000, 9000, 16000], h: [1, 0.15], a: 0.05, r: 0.1 }, ...rep(18, 0.05, { t: 2.8, d: 0.012, f: [18000], n: 0.4, a: 0.001, r: 0.01 }), { t: 4, d: 0.7, f: [8000, 11000, 7000], a: 0.05, r: 0.1 }]),
  },
  {
    slug: "afrika-fili", name: "Afrika fili", latin: "Loxodonta africana", group: "Memeli", habitat: "Savan", hz: [10, 17, 35],
    origin: "Gırtlaktan gelen 1–8 saniyelik gürleme. Temel frekansın çoğu insan kulağının altında kalır.",
    purpose: "Kilometrelerce ötedeki sürüyle haberleşme. Gürleme topraktan da titreşim olarak ilerler.",
    human: [1, "bilimsel", "Fil izleme ve çatışmayı önleme", "Gürlemeler sismik ve akustik alıcılarla izlenebiliyor. " + NONE],
    affected: [iyi("Fil sürüsü", "Uzaktaki aileler buluşur, tehlike haberi yayılır."), bilgi("Fil (arı sesi duyduğunda)", "Rahatsız edilmiş arı sesi çalındığında filler uzaklaşıyor.")],
    sources: [doi("10.1002/ece3.73220", "Fil gürlemelerinin sismik ve akustik izlenmesi (Ecology and Evolution)"), KING],
    synth: syn(6, 6, [{ t: 0.2, d: 4.6, f: [15, 18, 19, 16], h: [1, 0.8, 0.6, 0.35, 0.2, 0.1], a: 0.6, r: 1.2 }]),
  },
  {
    slug: "kedi", name: "Evcil kedi", latin: "Felis catus", group: "Evcil Hayvan", habitat: "Ev ve şehir", hz: [20, 28, 150],
    origin: "Ses tellerindeki bağ dokusu yastıkçıkları sayesinde, hem nefes alırken hem verirken süren titreşim.",
    purpose: "Yavru ile anne arasında yakınlık. Kediler korktuklarında ve yaralandıklarında da mırlar.",
    human: [0, "yok", "“Mırlama kemik iyileştirir” kanıtlanmadı", "İddia, mırlamanın titreşim tedavisiyle aynı frekansta olmasına dayanıyor. Ancak 202 kadınla yapılan 12 aylık denemede 30 ve 90 Hz titreşim platformu kemik yoğunluğunu değiştirmedi; mırlamanın kendisi tedavi olarak sınanmadı. Rahatlatıcı bulmanız ise gayet olağan."],
    affected: [iyi("Yavru kediler", "Göremedikleri ilk günlerde annenin titreşimini hissederler."), bilgi("Kedinin kendisi", "Mırlamanın kendini iyileştirmeye yaradığı bir hipotez; henüz gösterilmedi.")],
    sources: [doi("10.1016/j.cub.2023.09.014", "Herbst 2023, kedi gırtlağı mırlamayı nasıl üretir (Current Biology)"), doi("10.7326/0003-4819-155-10-201111150-00005", "Slatkovska 2011, titreşim tedavisi ve kemik yoğunluğu (Annals of Internal Medicine)")],
    synth: syn(6, 1, [0, 1, 2, 3].map((i) => ({ t: 0.05 + i * 1.45, d: 1.35, f: i % 2 ? [25, 26] : [28, 29], g: i % 2 ? 0.7 : 1, h: [0.5, 0.7, 0.9, 1, 0.9, 0.7, 0.6, 0.5, 0.4, 0.3, 0.25, 0.2], n: 0.08, a: 0.2, r: 0.25 }))),
  },
  {
    slug: "aslan", name: "Aslan", latin: "Panthera leo", group: "Memeli", habitat: "Savan", hz: [40, 195, 430],
    origin: "Kalın, yassı ses telleri düşük hava basıncıyla bile çok gür kükreme üretir. Frekanslar yaklaşıktır.",
    purpose: "Bölge ilanı, sürüyü toplama, rakibi uzak tutma.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Aslan sürüsü", "Dağılmış üyeler kükremeyle birbirini bulur."), kotu("Rakip erkekler", "Kükreme, bölgenin dolu olduğunu haber verir.")],
    sources: [doi("10.1121/1.2722507", "Pfefferle 2007, aslan kükremesi cinsiyet ve kondisyon (JASA)"), doi("10.1371/journal.pone.0027029", "Klemuk 2011, kükremeye uyarlanmış ses telleri (PLOS ONE)")],
    synth: syn(6, 1, [{ t: 0.1, d: 1.7, f: [130, 200, 170, 90], h: [1, 0.9, 0.8, 0.6, 0.5, 0.4, 0.3], n: 0.3, am: [32, 0.45], a: 0.25, r: 0.5 }, { t: 2.2, d: 1.3, f: [140, 195, 100], h: [1, 0.9, 0.8, 0.6, 0.4, 0.3], n: 0.3, am: [30, 0.5], a: 0.15, r: 0.5 }, ...rep(3, 0.75, { t: 3.7, d: 0.5, f: [120, 80], g: 0.7, h: [1, 0.8, 0.6, 0.4], n: 0.35, am: [28, 0.5], a: 0.08, r: 0.25 })]),
  },
  {
    slug: "kurt", name: "Bozkurt", latin: "Canis lupus", group: "Memeli", habitat: "Orman ve bozkır", hz: [150, 415, 780],
    origin: "Birkaç saniye süren, neredeyse saf tonlu uluma.",
    purpose: "Sürüyü toplama ve komşu sürülere yer bildirme. Uluma yapısı kurt soylarına göre değişir.",
    human: [1, "bilimsel", "Kurt sayımında kullanılıyor", "Ulumalar otomatik tanınarak sürüler zarar verilmeden izleniyor. " + NONE],
    affected: [iyi("Kurt sürüsü", "Av sonrası dağılan üyeler toplanır."), kotu("Komşu sürü", "Bölge sınırını duyurur, karşılaşmayı önler.")],
    sources: [doi("10.1093/cz/zox001", "Kurt soylarında uluma farkları (Current Zoology)"), doi("10.1038/s41598-025-11413-z", "Kurt ulumasının otomatik tanınması (Scientific Reports)")],
    synth: syn(6.5, 1, [{ t: 0.1, d: 3.6, f: [280, 430, 440, 415, 400, 300], h: [1, 0.35, 0.12], a: 0.3, r: 0.8 }, { t: 2.6, d: 3.4, f: [330, 540, 560, 520, 420], g: 0.7, h: [1, 0.3, 0.1], a: 0.4, r: 0.9 }]),
  },
  {
    slug: "kopek", name: "Köpek", latin: "Canis familiaris", group: "Evcil Hayvan", habitat: "İnsanın yanı", hz: [160, 880, 2630],
    origin: "Kısa ve patlamalı havlama. Perde, köpeğin boyuna ve durumuna göre çok değişir.",
    purpose: "Uyarı, oyun daveti, yalnızlık. Yabancıya havlama ile oyun havlaması ses olarak ayrılır.",
    human: [2, "uyarı", "İnsan, havlamadan duyguyu okuyabiliyor", "Dinleyiciler havlamanın perdesi, tonu ve aralığından köpeğin saldırgan mı, korkmuş mu, oyuncu mu olduğunu ayırt edebiliyor. Bu bir iletişim yararıdır, tedavi değildir."],
    affected: [iyi("Diğer köpekler ve sürü hayvanları", "Çoban köpeğinin havlaması yaklaşan tehlikeyi haber verir."), kotu("Yaban hayvanları", "Havlama, yırtıcı varlığı sinyali olarak kaçınmaya yol açabilir.")],
    sources: [doi("10.1016/j.applanim.2005.12.004", "Pongrácz 2006, havlamanın taşıdığı duygu bilgisi"), doi("10.1016/j.anbehav.2003.07.016", "Yin ve McCowan 2004, bağlama göre havlama (Animal Behaviour)")],
    synth: syn(4, 1, [0.1, 0.55, 1.7, 2.1, 2.5].map((t) => ({ t, d: 0.2, f: [500, 880, 480], h: [1, 0.7, 0.5, 0.3, 0.2], n: 0.35, a: 0.01, r: 0.1 }))),
  },
  {
    slug: "cuce-yarasa", name: "Cüce yarasa", latin: "Pipistrellus pipistrellus", group: "Memeli", habitat: "Şehir, orman kıyısı", hz: [42000, 45000, 70000],
    origin: "Gırtlaktan çıkan, birkaç milisaniyelik, tizden pese inen ultrases.",
    purpose: "Yankıyla yön bulma ve uçan böceği karanlıkta yakalama.",
    human: [2, "dolaylı", "Zararlı böcekleri azaltır", "Yarasalar bu sesle tarım zararlıları ve sivrisinekler dahil çok sayıda böcek avlar. Fayda sesin kendisinden değil avlanmadan gelir; ultrasesi duyamayız."],
    affected: [iyi("Yarasa", "Yankı, avın yönünü ve uzaklığını verir."), kotu("Gece kelebekleri", "Avlanırlar; bazı türler ultrasesi duyup kaçış manevrası yapar.")],
    sources: [doi("10.1098/rsbl.2025.0049", "Cüce yarasanın beslenmesi, ışık ve sıcaklık (Biology Letters)")],
    synth: syn(4, 0.05, [...rep(6, 0.42, { t: 0.05, d: 0.12, f: [70000, 50000, 45500, 45000], a: 0.005, r: 0.03 }), ...rep(14, 0.075, { t: 2.65, d: 0.035, f: [58000, 42000], g: 0.8, a: 0.003, r: 0.01 })], "20 kat yavaşlatılmış gibi kuruldu. Sondaki hızlanma, avı yakalama anıdır."),
  },
  {
    slug: "ev-faresi", name: "Ev faresi", latin: "Mus musculus", group: "Memeli", habitat: "Ev ve tarla", hz: [30000, 70000, 110000],
    origin: "Gırtlakta üretilen, sıçramalı ultrases heceleri.",
    purpose: "Erkek, dişiyi heceli bir şarkıyla kurlar. Yavrular da ultrasesle annesini çağırır.",
    human: [1, "bilimsel", "Konuşma ve otizm araştırmalarında model", "Fare şarkısı, ses öğrenmenin beyin temellerini araştırmada kullanılıyor. Dinlemenin bir sağlık etkisi yok; zaten duyamayız."],
    affected: [iyi("Dişi fare", "Şarkı kur sinyali taşır."), iyi("Yavru fare", "Yuvadan düşen yavruyu anne ultrasesten bulur."), kotu("Fare (kedi duyarsa)", "Kedi yaklaşık 64–79 kHz’e kadar duyabildiği için sesi yakalayabilir.")],
    sources: [doi("10.1371/journal.pone.0046610", "Arriaga 2012, farenin ultrases şarkısı (PLOS ONE)")],
    synth: syn(4, 0.03125, [[0.1, 60000, 78000], [0.42, 72000, 66000], [0.7, 58000, 90000], [1.05, 70000, 71000], [1.5, 82000, 62000], [1.85, 60000, 80000], [2.3, 75000, 95000], [2.7, 70000, 58000], [3.1, 64000, 84000]].map(([t, a, b]) => ({ t, d: 0.2, f: [a, (a + b) / 2 + 4000, b], a: 0.02, r: 0.05 }))),
  },
  {
    slug: "insan", name: "İnsan (mırıldanma)", latin: "Homo sapiens", group: "Memeli", habitat: "Her yer", hz: [85, 130, 255],
    origin: "Ses tellerinin titreşimi. Konuşmada temel frekans erkekte yaklaşık 85–180, kadında 165–255 Hz.",
    purpose: "Konuşma, şarkı, ninni; mırıldanma burun ve sinüslerde hava salınımı yaratır.",
    human: [1, "doğrudan", "Mırıldanmak sinüsleri havalandırıyor", "10 sağlıklı kişide mırıldanırken burundaki nitrik oksit, sessiz nefese göre 15 kat arttı. Bunun hastalığı iyileştirdiği anlamına gelmediğini unutmayın; ölçülen şey hava değişimi."],
    affected: [iyi("Bebek", "Tanıdık ses ve ninni, bebeğin bakım vereni tanımasına yardım eder."), bilgi("Köpek ve kedi", "Tanıdık insan sesini yabancınınkinden ayırt edebilirler.")],
    sources: [doi("10.1164/rccm.200202-138bc", "Weitzberg 2002, mırıldanma ve nitrik oksit (AJRCCM)")],
    synth: syn(6, 1, [{ t: 0.1, d: 2.6, f: [130, 131, 130], h: [1, 0.45, 0.2, 0.08], am: [5, 0.12], a: 0.3, r: 0.6 }, { t: 3, d: 2.7, f: [146, 146, 130], h: [1, 0.45, 0.2, 0.08], am: [5, 0.12], a: 0.3, r: 0.8 }]),
  },
  {
    slug: "bulbul", name: "Bülbül", latin: "Luscinia megarhynchos", group: "Kuş", habitat: "Çalılık, dere boyu", hz: [1000, 2250, 8000],
    origin: "Kuşların iki kanallı ses organı sirinks. Islıklar, triller ve gür tıkırtılar art arda gelir.",
    purpose: "Gece eş çağırma, gündüz bölge savunma. Komşusunun ıslık perdesine anında uyum sağlayabilir.",
    human: [2, "doğrudan", "Kuş sesi kaygıyı kısa süreli azaltıyor", "295 kişilik deneyde 6 dakika kuş sesi kaygı ve paranoyayı azalttı. 36 yayını tarayan derleme de doğal seslerde daha az stres buldu. Etki kuş sesi için geneldir, tek bir Hz değerine ait değildir."],
    affected: [iyi("Dişi bülbül", "Şarkı, erkeğin kondisyonu hakkında bilgi taşır."), bilgi("Komşu erkek", "Islık perdesini eşleştirerek karşılık verir.")],
    sources: [doi("10.1016/j.cub.2023.06.044", "Bülbüller ıslık perdesini gerçek zamanlı eşliyor (Current Biology)"), STOBBE, BUXTON],
    synth: syn(6.5, 1, [...rep(5, 0.32, { t: 0.1, d: 0.26, f: [2250, 2250], a: 0.05, r: 0.08 }), ...rep(14, 0.06, { t: 1.9, d: 0.045, f: [4200, 2600], a: 0.005, r: 0.02 }), ...rep(7, 0.11, { t: 3.2, d: 0.09, f: [1500, 3300, 1800], a: 0.01, r: 0.03 }), ...rep(20, 0.035, { t: 4.4, d: 0.025, f: [3600, 5200], a: 0.004, r: 0.01 }), { t: 5.4, d: 0.5, f: [2800, 5600, 3000], a: 0.05, r: 0.15 }]),
  },
  {
    slug: "karatavuk", name: "Karatavuk", latin: "Turdus merula", group: "Kuş", habitat: "Bahçe ve orman", hz: [1500, 2300, 8000],
    origin: "Sirinks. Flütümsü, yavaş motifler ve ucunda tiz bir cıvıltı.",
    purpose: "Alacakaranlıkta bölge ilanı. Şarkı yapısı habitatın gürültüsüne göre değişir.",
    human: [2, "doğrudan", "Kuş sesi kaygıyı kısa süreli azaltıyor", "Bulgu kuş sesleri için geneldir: 6 dakikalık dinleme kaygıyı azalttı, derlemede stres ve rahatsızlık düştü. Yalnızca karatavuğa özgü bir doz veya frekans yoktur."],
    affected: [iyi("Eş ve yavrular", "Tanıdık şarkı, bölgenin korunduğunu bildirir."), kotu("Karatavuk (trafik gürültüsü)", "Alçak notaları trafik örter.")],
    sources: [doi("10.1007/s00265-009-0857-8", "Karatavuk şarkısı ve gürültü (Behav. Ecol. Sociobiol.)"), STOBBE, BUXTON],
    synth: syn(6, 1, [{ t: 0.1, d: 0.35, f: [1900, 2300], a: 0.04, r: 0.08 }, { t: 0.5, d: 0.4, f: [2700, 2100], a: 0.04, r: 0.1 }, { t: 0.95, d: 0.5, f: [1750, 2285, 2285], a: 0.05, r: 0.12 }, ...rep(6, 0.06, { t: 1.5, d: 0.045, f: [5500, 7200], g: 0.4, a: 0.005, r: 0.02 }), { t: 3, d: 0.45, f: [2300, 1900, 2500], a: 0.04, r: 0.1 }, { t: 3.5, d: 0.35, f: [2000, 2850], a: 0.04, r: 0.08 }, { t: 3.95, d: 0.55, f: [2285, 1700], a: 0.05, r: 0.15 }]),
  },
  {
    slug: "puhu", name: "Puhu", latin: "Bubo bubo", group: "Kuş", habitat: "Kayalık ve orman", hz: [300, 420, 450],
    origin: "Sirinks ve şişen boğaz kesesi. Neredeyse saf, tok bir “u-hu”.",
    purpose: "Gece bölge ilanı ve eşle düet. Çağrı bireyi tanımaya yetecek kadar kişiseldir.",
    human: [1, "bilimsel", "Bireyleri sesinden sayma", "Araştırmacılar puhuları yakalamadan, seslerinden tek tek izleyebiliyor. " + NONE],
    affected: [iyi("Eşi", "Düet, çiftin bağını ve bölgeyi korur."), kotu("Kemirgenler ve küçük kuşlar", "Baykuş sesi duyulduğunda hareketlerini azaltabilirler.")],
    sources: [doi("10.1111/j.1474-919x.2007.00776.x", "Grava 2007, puhularda bireysel akustik izleme (Ibis)")],
    synth: syn(5, 1, rep(2, 2.4, { t: 0.2, d: 0.75, f: [380, 423, 360], h: [1, 0.12, 0.04], a: 0.08, r: 0.35 })),
  },
  {
    slug: "guguk", name: "Guguk kuşu", latin: "Cuculus canorus", group: "Kuş", habitat: "Açık orman, sazlık", hz: [500, 650, 760],
    origin: "Sirinks. Birincisi tiz, ikincisi pes iki nota.",
    purpose: "Erkeğin bölge çağrısı. Üç notalı “gu-gu-guk” sürümü dişiyle iletişimde ayrı bir işlev kazanmış görünüyor.",
    human: [1, "doğrudan", "Doğa sesi olarak dinlendirici olabilir", "Doğal ses derlemesi genel yarar gösteriyor; guguk sesi özelinde ayrı bir çalışma göstermiyoruz."],
    affected: [iyi("Dişi guguk", "Üç notalı çağrı dişiye yönelik mesaj taşıyor."), kotu("Saz bülbülleri", "Guguk, yumurtasını onların yuvasına bırakır; çağrısı tehdittir.")],
    sources: [doi("10.1038/s41598-022-05661-6", "Moskát 2022, gugukta çağrı kuralları (Scientific Reports)"), BUXTON],
    synth: syn(4.5, 1, rep(3, 1.4, { t: 0.1, d: 0.2, f: [690, 650], h: [1, 0.08], a: 0.03, r: 0.08 }).concat(rep(3, 1.4, { t: 0.48, d: 0.32, f: [539, 530], h: [1, 0.08], a: 0.04, r: 0.12 }))),
  },
  {
    slug: "kaya-guvercini", name: "Güvercin", latin: "Columba livia", group: "Kuş", habitat: "Şehir ve kayalık", hz: [200, 320, 600],
    origin: "Sirinks. Şişen yemek borusu bir filtre gibi çalışıp sesi yumuşatır.",
    purpose: "Kur ve yuva çağrısı.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Dişi güvercin", "Kur ötüşü, eşleşme davranışının parçasıdır.")],
    sources: [doi("10.1073/pnas.1232227100", "Kumru ötüşünde rezonansla süzme (PNAS)")],
    synth: syn(5, 1, rep(2, 2.4, { t: 0.1, d: 0.35, f: [240, 290], h: [1, 0.25], am: [22, 0.4], a: 0.05, r: 0.1 }).concat(rep(2, 2.4, { t: 0.55, d: 1.2, f: [300, 340, 320, 240], h: [1, 0.25, 0.08], am: [24, 0.5], a: 0.08, r: 0.35 }))),
  },
  {
    slug: "anna-sinekkusu", name: "Anna sinekkuşu", latin: "Calypte anna", group: "Kuş", habitat: "Bahçe, Kuzey Amerika kıyısı", hz: [40, 40, 400],
    origin: "Saniyede yaklaşık 40 kanat vuruşu. Vınlamayı, kanattaki kaldırma ve sürükleme kuvvetinin salınımı üretir.",
    purpose: "Vınlama uçuşun yan ürünü. Kur dalışında ise kuyruk tüyleri yaklaşık 4 kHz’lik bir çığlık çıkarır.",
    human: [1, "bilimsel", "Sessiz pervane tasarımına veri", "Vınlamanın fiziği, çırpan kanatlı araçların gürültüsünü anlamaya yardım ediyor. " + NONE],
    affected: [iyi("Dişi sinekkuşu", "Dalıştaki kuyruk sesi kur gösterisinin parçasıdır.")],
    sources: [doi("10.7554/elife.63107", "Hightower 2021, sinekkuşu neden vınlar (eLife)")],
    synth: syn(5, 1, [{ t: 0.1, d: 4.7, f: [40, 41, 39, 40], h: [1, 1, 0.7, 0.6, 0.45, 0.35, 0.25, 0.2, 0.15, 0.1], n: 0.06, a: 0.5, r: 0.8 }]),
  },
  {
    slug: "tepeli-devekusu", name: "Tepeli devekuşu (kazuar)", latin: "Casuarius casuarius", group: "Kuş", habitat: "Yağmur ormanı", hz: [23, 32, 32],
    origin: "Göğüsten gelen bom sesleri. Kazuar cinsinde, kuşlarda bilinen en pes sesler kaydedildi.",
    purpose: "Sık bitki örtüsünde uzağa ulaşma. Alçak ses yaprakların arasından daha az kayıpla geçer.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Diğer kazuarlar", "Birbirini göremeyen, yalnız yaşayan bireylerin haberleşmesini sağlar.")],
    sources: [doi("10.1093/auk/120.4.1062", "Mack ve Jones 2003, kazuarların pes sesleri (The Auk)")],
    synth: syn(5.5, 4, rep(3, 1.7, { t: 0.1, d: 1.1, f: [32, 31, 28], h: [1, 0.5, 0.2], am: [6, 0.4], a: 0.1, r: 0.5 })),
  },
  {
    slug: "bal-arisi", name: "Bal arısı", latin: "Apis mellifera", group: "Böcek", habitat: "Çayır, kovan", hz: [100, 250, 600],
    origin: "Göğüs kaslarının titreşimi ve kanat vuruşu. Kovan sesinde 100 ve 300 Hz çevresi öne çıkar.",
    purpose: "Uçuş, kovan içi uyarı, kraliçe arının ötüşü.",
    human: [2, "dolaylı", "Tarlayı filden, sofrayı kıtlıktan korur", "Arı sesi filleri tarladan uzaklaştırabiliyor; arılar ayrıca birçok ürünü tozlaştırıyor. “Arı uğultusu iyileştirir” iddiası için yeterli kanıt yok."],
    affected: [iyi("Akşam çuhaları (Oenothera)", "Arı sesini duyan çiçek 3 dakika içinde daha tatlı nektar üretiyor."), bilgi("Fil", "Rahatsız edilmiş arıların sesini duyunca kaçıyor.")],
    sources: [doi("10.3390/s25144424", "Bal arısı seslerinin spektrumu (Sensors)"), KING, VEITS],
    synth: syn(5, 1, [{ t: 0.05, d: 4.8, f: [245, 252, 240, 256, 248], h: [1, 0.8, 0.5, 0.35, 0.25, 0.15], n: 0.1, am: [7, 0.15], a: 0.4, r: 0.6 }]),
  },
  {
    slug: "toprak-bombusu", name: "Toprak bombus arısı", latin: "Bombus terrestris", group: "Böcek", habitat: "Çayır, sera", hz: [200, 310, 460],
    origin: "Kanatlar kapalıyken çalışan uçuş kasları çiçeği titretir: “vızıltıyla tozlaşma”.",
    purpose: "Tüp biçimli başçıklarda saklı poleni silkeleyip dökmek.",
    human: [3, "dolaylı", "Domates, patlıcan ve yaban mersini verimi", "Bu bitkilerin poleni titreşimle dökülür. Bombus arıları bu yüzden seralarda yaygın olarak kullanılır. Fayda besin yoluyla gelir; sesi dinlemekle değil."],
    affected: [iyi("Domates ve patlıcan", "Titreşim poleni serbest bırakır, meyve tutumu artar."), iyi("Bombus kolonisi", "Başka arıların ulaşamadığı polene erişir.")],
    sources: [doi("10.1093/aob/mcad189", "Titreşimle polen toplamanın nedenleri (Annals of Botany)"), doi("10.1093/hr/uhaf053", "Titreşim domates meyvesini büyütüyor (Horticulture Research)")],
    synth: syn(5, 1, [{ t: 0.1, d: 1.6, f: [180, 190, 185], h: [1, 0.8, 0.6, 0.4, 0.2], n: 0.12, a: 0.3, r: 0.2 }, ...[1.9, 2.7, 3.4, 4.1].map((t) => ({ t, d: 0.55, f: [300, 320, 310], h: [1, 0.9, 0.6, 0.5, 0.3, 0.2], n: 0.08, a: 0.04, r: 0.1 }))]),
  },
  {
    slug: "sari-humma-sivrisinegi", name: "Sarı humma sivrisineği", latin: "Aedes aegypti", group: "Böcek", habitat: "Tropik şehirler", hz: [400, 400, 1200],
    origin: "Kanat vuruşu: dişide 400 Hz, erkekte 600 Hz.",
    purpose: "Çift, uçarken seslerini 1.200 Hz’lik ortak harmonikte buluşturur; bu bir kur düetidir.",
    human: [1, "bilimsel", "Hastalık taşıyan türle mücadele araştırması", "Çiftleşme sesini anlamak, sivrisinek denetimi için ipucu veriyor. Vızıltının kendisinin yararı yok: dişi, dang ve sarı humma bulaştırabilir."],
    affected: [iyi("Erkek sivrisinek", "Dişiyi kanat sesinden bulur."), kotu("İnsan", "Vızıltı, hastalık taşıyabilen bir böceğin yakında olduğu anlamına gelir.")],
    sources: [doi("10.1126/science.1166541", "Cator 2009, sivrisineklerin aşk düeti (Science)")],
    synth: syn(6, 1, [{ t: 0.1, d: 5.6, f: [420, 440, 410, 400, 400], h: [1, 0.6, 0.5, 0.2, 0.1], a: 0.8, r: 0.8 }, { t: 1.6, d: 3.9, f: [650, 640, 605, 600, 600], g: 0.6, h: [1, 0.6, 0.2], a: 0.8, r: 0.8 }]),
  },
  {
    slug: "iki-benekli-cirkir", name: "İki benekli cırcır böceği", latin: "Gryllus bimaculatus", group: "Böcek", habitat: "Tarla, Akdeniz", hz: [4400, 5000, 5400],
    origin: "Ön kanatların birbirine sürtülmesi. Kanattaki “arp” bölgesi rezonatör gibi çalışır.",
    purpose: "Erkek, dişiyi çağırır. Dişi, darbe aralığı doğru olan sese yürür.",
    human: [1, "doğrudan", "Doğa sesi olarak dinlendirici olabilir", "Doğal ses derlemesi genel yarar gösteriyor; cırcır böceği özelinde ayrı bir çalışma göstermiyoruz."],
    affected: [iyi("Dişi cırcır böceği", "Yakın bir türde dişiler en iyi 4,5 kHz’lik taşıyıcı sese yanıt verdi."), kotu("Ötüşen erkek", "Ses, parazit sinekleri ve avcıları da çekebilir.")],
    sources: [doi("10.1242/jeb.241802", "Dişi cırcır böceklerinin şarkı seçimi (J. Exp. Biology)"), BUXTON],
    synth: syn(4, 1, [0.1, 0.75, 1.4, 2.05, 2.7, 3.35].flatMap((s) => rep(4, 0.04, { t: 0, d: 0.024, f: [5000, 4900], a: 0.004, r: 0.01 }, s))),
  },
  {
    slug: "agustos-bocegi", name: "Ağustos böceği", latin: "Cicada orni", group: "Böcek", habitat: "Zeytinlik, çamlık", hz: [4000, 4800, 7000],
    origin: "Karındaki timbal zarları hızla içe ve dışa bükülür; boş karın sesi büyütür.",
    purpose: "Erkek çağrısı. Aynı ağaçlardaki türler farklı ses özellikleriyle ayrışır.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Dişi ağustos böceği", "Kendi türünün erkeğini sesten tanır."), bilgi("Diğer erkekler", "Kendi türünün çağrısına seçici yanıt verirler.")],
    sources: [doi("10.1007/s00114-003-0432-5", "Sueur 2003, Cicada orni çağrısının yayılması (Naturwissenschaften)"), doi("10.1127/entom.gen/29/2006/47", "Simões 2006, erkeklerin seçici yanıtı (Entomologia Generalis)")],
    synth: syn(4, 1, rep(20, 0.195, { t: 0.02, d: 0.11, f: [4800, 4700], h: [1, 0.1], n: 0.25, am: [190, 0.7], a: 0.02, r: 0.05 })),
  },
  {
    slug: "boga-kurbagasi", name: "Boğa kurbağası", latin: "Lithobates catesbeianus", group: "Amfibi", habitat: "Göl ve bataklık", hz: [100, 200, 1500],
    origin: "Şişen boğaz kesesi. Enerji iki bantta toplanır: 200 Hz ve 1.400 Hz çevresi.",
    purpose: "Erkeğin çiftleşme ve bölge çağrısı.",
    human: [1, "bilimsel", "İşitmenin nasıl çalıştığını öğretti", "Boğa kurbağası çağrısı, beynin ses tanımasını araştıran çalışmalarda model oldu. " + NONE],
    affected: [iyi("Dişi boğa kurbağası", "Çağrıyı izleyerek erkeği bulur."), kotu("Yerli kurbağalar", "İstilacı olduğu yerde çağrısı, yerli türlerin sesini değiştirmesine yol açıyor.")],
    sources: [doi("10.1163/156853968x00306", "Capranica 1968, boğa kurbağasının ses dağarcığı (Behaviour)"), doi("10.1098/rsbl.2012.0412", "İstilacı çağrının yerli kurbağalara etkisi (Biology Letters)")],
    synth: syn(5, 1, rep(4, 1.2, { t: 0.1, d: 0.75, f: [98, 104, 100], h: [0.4, 1, 0.7, 0.3, 0.15, 0.1, 0.1, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.32, 0.25, 0.1], a: 0.12, r: 0.25 })),
  },
  {
    slug: "koki-kurbagasi", name: "Koki kurbağası", latin: "Eleutherodactylus coqui", group: "Amfibi", habitat: "Porto Riko ormanları", hz: [1100, 1160, 2900],
    origin: "Boğaz kesesi. Biri pes “ko”, diğeri tiz “ki” iki nota. Perde bireyin boyuna göre değişir.",
    purpose: "Tek çağrıda iki mesaj: “ko” rakip erkeklere, “ki” dişilere.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Dişi koki", "Kulağı “ki” notasına daha duyarlı."), kotu("Rakip erkek", "Kulağı “ko” notasına ayarlı; bölgenin dolu olduğunu anlar.")],
    sources: [doi("10.1126/science.1257772", "Narins 1976, koki kurbağasında cinsiyete göre işitme (Science)")],
    synth: syn(5, 1, rep(3, 1.6, { t: 0.1, d: 0.11, f: [1160, 1160], a: 0.015, r: 0.03 }).concat(rep(3, 1.6, { t: 0.28, d: 0.18, f: [1900, 2150], a: 0.02, r: 0.05 }))),
  },
  {
    slug: "amerikan-timsahi", name: "Amerikan timsahı", latin: "Alligator mississippiensis", group: "Sürüngen", habitat: "Bataklık", hz: [10, 19, 250],
    origin: "Akciğer havasıyla böğürme. İnfrases bileşeni sırtındaki suyu fıskiye gibi sıçratır.",
    purpose: "Kur ve boy gösterisi; ses yolu rezonansı beden büyüklüğünü ele verir.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Dişi ve rakip timsahlar", "Böğürmeden karşıdakinin büyüklüğünü kestirebilirler.")],
    sources: [doi("10.1242/jeb.119552", "Reber 2015, timsahgillerde ses yolu rezonansı (J. Exp. Biology)"), doi("10.1670/12-110", "Dinets 2013, su altında ses yönü bulma (J. Herpetology)")],
    synth: syn(6, 6, [{ t: 0.1, d: 1, f: [18, 19], h: [1, 0.6, 0.3], a: 0.3, r: 0.4 }, { t: 1.4, d: 1.8, f: [19, 24, 20], h: [1, 1, 0.9, 0.7, 0.5, 0.4, 0.3], n: 0.15, am: [16, 0.4], a: 0.2, r: 0.5 }, { t: 3.7, d: 1.8, f: [19, 25, 19], h: [1, 1, 0.9, 0.7, 0.5, 0.4, 0.3], n: 0.15, am: [16, 0.4], a: 0.2, r: 0.6 }]),
  },
  {
    slug: "cingirakli-yilan", name: "Batı elmas çıngıraklı yılanı", latin: "Crotalus atrox", group: "Sürüngen", habitat: "Çöl ve çalılık", hz: [2000, 4550, 20000],
    origin: "Kuyruktaki keratin halkalar saniyede onlarca kez birbirine çarpar ve geniş bantlı hışırtı çıkarır.",
    purpose: "“Beni fark et, yaklaşma” uyarısı.",
    human: [2, "uyarı", "Isırılmadan önce uyarır", "Yaklaştıkça çıngırak hızı birden artıyor. Sanal ortam deneyinde insanlar bu yüzden yılanı olduğundan yakın algıladı."],
    affected: [iyi("Yılanın kendisi", "Üstüne basılmaktan ve zehrini harcamaktan kurtulur."), iyi("Büyük memeliler", "Uyarıyı alıp uzak durabilirler.")],
    sources: [doi("10.1016/j.cub.2021.07.018", "Forsthofer 2021, çıngırak sesi ve mesafe algısı (Current Biology)")],
    synth: syn(5, 1, [{ t: 0.05, d: 2.6, f: [4550], n: 0.9, am: [38, 0.85], a: 0.4, r: 0.05 }, { t: 2.65, d: 2.2, f: [5200], n: 0.9, am: [80, 0.75], a: 0.03, r: 0.4 }], "Ortadaki sıçrama, yaklaşan birine verilen tepkiyi gösterir."),
  },
  {
    slug: "palyaco-baligi", name: "Palyaço balığı", latin: "Amphiprion ocellaris", group: "Balık", habitat: "Mercan resifi", hz: [450, 600, 800],
    origin: "Çeneyi hızla kapatınca dişler çarpışır; ses, kaburga ve yüzme kesesi üzerinden yayılır.",
    purpose: "Şakayığı savunma ve grupta sıralamayı bildirme. Değerler palyaço balıkları grubu için yaklaşıktır.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Gruptaki küçük balıklar", "Sıralama sesle bildirilince kavga azalır."), kotu("Davetsiz balıklar", "Tık sesleri şakayıktan uzaklaştırma uyarısıdır.")],
    sources: [doi("10.1371/journal.pone.0049179", "Palyaço balıklarının sesleri: genel bakış (PLOS ONE)")],
    synth: syn(4, 1, [0.1, 1.3, 2.6].flatMap((s) => rep(5, 0.11, { t: 0, d: 0.03, f: [650, 550], h: [1, 0.5, 0.2], n: 0.15, a: 0.002, r: 0.02 }, s))),
  },
  {
    slug: "tabanca-karidesi", name: "Tabanca karidesi", latin: "Alpheus distinguendus", group: "Eklembacaklı", habitat: "Resif, kumlu dip", hz: [2000, 4000, 200000],
    origin: "Kıskaç kapanınca fışkıran su bir kabarcık yaratır; ses, kabarcığın çökmesinden gelir.",
    purpose: "Av sersemletme, rakibi uyarma. Binlercesi birlikte resifin çıtırtılı arka plan sesini kurar.",
    human: [1, "dolaylı", "Resif onarımına yardım edebilir", "Bozulmuş resifte sağlıklı resif sesi çalınınca balık sayısı iki katına çıktı. Balıkçılık ve kıyı koruması için dolaylı bir umut; henüz erken."],
    affected: [iyi("Genç resif balıkları", "Sağlıklı resif sesi, yerleşecekleri yeri buldurur."), kotu("Küçük av canlıları", "Kabarcık şoku onları sersemletir.")],
    sources: [doi("10.1038/s41467-019-13186-2", "Gordon 2019, ses ile resif canlandırma (Nature Communications)"), doi("10.1038/srep34230", "Akdeniz kıyısında karides sesleri (Scientific Reports)")],
    synth: syn(4, 0.5, Array.from({ length: 46 }, (_, i) => ({ t: +(0.05 + ((i * 0.6180339) % 1) * 3.8).toFixed(3), d: 0.012, f: [4000 + (i % 7) * 900], g: 0.25 + ((i * 37) % 10) / 13, n: 0.8, a: 0.0004, r: 0.011 }))),
  },
  {
    slug: "domates", name: "Domates bitkisi", latin: "Solanum lycopersicum", group: "Bitki", habitat: "Tarla ve sera", hz: [20000, 49600, 150000],
    origin: "Susuz kalan veya kesilen bitki, ultrases tıkırtıları yayar. Muhtemel neden, su borularında oluşan kabarcıklar.",
    purpose: "Bilinçli bir çığlık değil, büyük olasılıkla fiziksel bir yan ürün; yine de başkaları için bilgi taşıyor.",
    human: [1, "bilimsel", "Susuzluğu sesten anlayan sulama", "Yapay zekâ, bitkinin susuz mu kesilmiş mi olduğunu yalnızca sesten ayırt edebildi. Bu, su tasarruflu tarım için umut verici; henüz yaygın bir uygulama değil."],
    affected: [iyi("Dişi güveler", "Yumurta bırakacağı yeri seçerken bitki tıkırtılarını hesaba katıyor."), bilgi("Yarasa ve fareler", "Bu bandı duyabilirler; yararlandıkları henüz gösterilmedi.")],
    sources: [KHAIT, SELTZER],
    synth: syn(5, 0.04, [0.2, 0.9, 1.15, 2, 2.7, 3.1, 3.2, 4.1, 4.6].map((t, i) => ({ t, d: 0.03, f: [52000, 47000], g: 0.6 + (i % 3) * 0.2, n: 0.25, a: 0.001, r: 0.025 })), "Gerçekte saatte 30–50 tıkırtı çıkar; burada beş saniyeye sıkıştırıldı."),
  },
  {
    slug: "esek-cicegi", name: "Kumul akşam çuhası", latin: "Oenothera drummondii", group: "Bitki", habitat: "Kıyı kumulları", hz: [200, 350, 500],
    origin: "Bu frekansı bitki yaymaz, algılar: çanak biçimli çiçek arı sesiyle titreşir.",
    purpose: "Tozlaştırıcının geldiğini anlayıp ödülü artırmak. Daha tiz seslere yanıt vermedi.",
    human: [1, "bilimsel", "Bitkiler duyabilir mi sorusuna ilk yanıtlar", "Bulgu, tozlaşmayı ve gürültünün bitkilere etkisini anlamak için önemli. " + NONE],
    affected: [iyi("Arı ve gece kelebekleri", "Üç dakika içinde daha tatlı nektar bulurlar."), iyi("Çiçeğin kendisi", "Çapraz tozlaşma şansı artabilir.")],
    sources: [VEITS],
    synth: syn(5, 1, [{ t: 0.05, d: 4.8, f: [230, 350, 480, 350, 260], h: [1, 0.6, 0.3], n: 0.05, a: 1, r: 1.2 }], "Çiçeğin yanıt verdiği arı bandı çalınır; çiçek ses çıkarmaz."),
  },
  {
    slug: "misir", name: "Mısır", latin: "Zea mays", group: "Bitki", habitat: "Tarla", hz: [200, 220, 300],
    origin: "Genç kökler 200–300 Hz’lik sese doğru büyüyerek tepki veriyor.",
    purpose: "Titreşimle çevreyi algılama. Su sesiyle ilişkisi hâlâ araştırılıyor.",
    human: [1, "bilimsel", "Sesle tarım araştırması", "Sesin kök büyümesine etkisi tarım için araştırılıyor; tarlada doğrulanmış bir öneri henüz yok."],
    affected: [bilgi("Mısır kökü", "Ses kaynağına doğru eğilme gözlendi.")],
    sources: [doi("10.1016/j.tplants.2012.03.002", "Gagliano 2012, bitki biyoakustiğini anlamak (Trends in Plant Science)")],
    synth: syn(4, 1, [{ t: 0.1, d: 3.7, f: [200, 220, 260, 300, 220], h: [1, 0.1], a: 0.5, r: 0.6 }], "Kökün yanıt verdiği bant çalınır."),
  },
  {
    slug: "ekmek-mayasi", name: "Ekmek mayası", latin: "Saccharomyces cerevisiae", group: "Mantar", habitat: "Hamur, meyve kabuğu", hz: [800, 1100, 1600],
    origin: "Hücre duvarı 3 nanometrelik salınımlar yapar. Atomik kuvvet mikroskobuyla ölçüldü; havada duyulacak bir ses değildir.",
    purpose: "Hücre içi moleküler motorların etkinliği. Metabolizma durdurulunca titreşim de kesiliyor.",
    human: [1, "bilimsel", "Hücre sağlığını titreşimden okuma", "Titreşimin kesilmesi hücrenin durduğunu gösterdiği için teşhis araçlarına esin veriyor; dinlemenin sağlık yararı yok."],
    affected: [bilgi("Maya hücresi", "Titreşim, canlı metabolizmanın izidir.")],
    sources: [doi("10.1126/science.1097640", "Pelling 2004, maya hücresinin titreşimi (Science)")],
    synth: syn(5, 1, [{ t: 0.05, d: 4.8, f: [900, 1000, 1200, 1500, 1300, 1100], h: [1, 0.08], am: [3, 0.25], a: 0.6, r: 0.8 }], "Sıcaklık arttıkça titreşimin hızlanması canlandırıldı."),
  },
  {
    slug: "asma", name: "Asma (üzüm)", latin: "Vitis vinifera", group: "Bitki", habitat: "Bağ", hz: [20000, 45000, 100000], signal: "ultrases", band: true,
    basis: "Asma için tek bir baskın değer bildirilmedi. Aralık, stresli bitki seslerinin kaydedildiği yaklaşık 20–100 kHz bandıdır.",
    origin: "Kesilen asmadan ultrases tıkırtıları kaydedildi; odunsu gövdesinden ise kaydedilmedi.", purpose: "Bilinçli bir iletişim olduğu gösterilmedi; büyük olasılıkla fiziksel bir yan ürün.",
    human: [1, "bilimsel", "Bağda susuzluğu sesten anlama fikri", "Aynı çalışmada domates ve tütünün durumu yalnızca sesten ayırt edilebildi. Asma için bu henüz yapılmadı; yalnızca ses çıkardığı gösterildi."],
    affected: [bilgi("Bu bandı duyan böcek ve memeliler", "Tıkırtılar birkaç metreden algılanabilecek güçtedir.")], sources: [KHAIT],
    synth: syn(5, 0.04, plantClicks([0.3, 1.1, 1.3, 2.4, 3.6, 3.75, 4.5]), "Tıkırtıların sıklığı temsilidir."),
  },
  {
    slug: "bugday", name: "Buğday", latin: "Triticum aestivum", group: "Bitki", habitat: "Tarla", hz: [20000, 45000, 100000], signal: "ultrases", band: true,
    basis: "Buğday için tek bir baskın değer bildirilmedi. Aralık, stresli bitki seslerinin kaydedildiği yaklaşık 20–100 kHz bandıdır.",
    origin: "Susuz kalan buğdaydan ultrases tıkırtıları kaydedildi.", purpose: "Büyük olasılıkla su kaybının fiziksel bir sonucu; başkaları için bilgi taşıyabilir.",
    human: [1, "bilimsel", "Kuraklığı erken fark etme umudu", "Bitkinin susuzluğunu sesten izlemek su tasarruflu tarım için araştırılıyor. Tarlada kullanılan bir yöntem henüz değil."],
    affected: [bilgi("Bu bandı duyan böcek ve memeliler", "Tıkırtılar birkaç metreden algılanabilecek güçtedir.")], sources: [KHAIT],
    synth: syn(5, 0.04, plantClicks([0.2, 0.5, 1.6, 2.2, 2.35, 3.3, 4.2, 4.4]), "Tıkırtıların sıklığı temsilidir."),
  },
  {
    slug: "yastik-kaktusu", name: "Yastık kaktüsü", latin: "Mammillaria spinosissima", group: "Bitki", habitat: "Kurak kayalıklar", hz: [20000, 45000, 100000], signal: "ultrases", band: true,
    basis: "Tek bir baskın değer bildirilmedi; aralık yaklaşık 20–100 kHz bandıdır.",
    origin: "Kesilen kaktüsten ultrases tıkırtıları kaydedildi.", purpose: "Bilinen bir işlevi yok.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE], affected: [], sources: [KHAIT],
    synth: syn(5, 0.04, plantClicks([0.8, 2.1, 3.9]), "Tıkırtıların sıklığı temsilidir."),
  },
  {
    slug: "mazi", name: "Mazı ağacı", latin: "Thuja occidentalis", group: "Bitki", habitat: "Orman, park", hz: [100000, 300000, 1000000], signal: "ultrases", band: true,
    basis: "Gövdeye temas eden algılayıcıyla ölçülen bant: 0,1–1 MHz. Havada duyulacak bir ses değildir.",
    origin: "Susuz kalan ağacın odununda su sütunu kopar ve oluşan kabarcık (kavitasyon) ultrases darbesi yayar.", purpose: "İletişim değil, su stresinin fiziksel izi.",
    human: [1, "bilimsel", "Ağacın susuzluğunu dinlemek", "Gövde algılayıcıları bu darbeleri sayarak ağaçların su durumunu incelemekte kullanılıyor. Benzer yayımlar sarıçam ve tüylü meşede de kaydedildi."],
    affected: [],
    sources: [doi("10.1104/pp.72.4.1094", "Tyree ve Dixon 1983, mazıda ultrases yayımı (Plant Physiology)"), doi("10.1111/j.1469-8137.2008.02521.x", "Zweifel 2008, kuraklıktaki sarıçam ve meşede ultrases (New Phytologist)")],
    synth: syn(5, 1 / 64, Array.from({ length: 30 }, (_, i) => ({ t: +(0.05 + ((i * 0.6180339) % 1) * 4.8).toFixed(3), d: 0.012, f: [300000, 220000], n: 0.5, g: 0.4 + ((i * 7) % 6) / 10, a: 0.0005, r: 0.01 }))),
  },
  {
    slug: "yaprak-kesen-karinca", name: "Yaprak kesen karınca", latin: "Atta cephalotes", group: "Böcek", habitat: "Tropik orman", hz: [20000, 35000, 60000], signal: "titreşim", band: true,
    basis: "Havaya yayılan ses 20–60 kHz’de yoğunlaşır. Asıl mesaj yerden giden titreşimdir.",
    origin: "Karnındaki törpümsü yüzeyi bir kazıyıcıya sürterek cırlar (stridülasyon).", purpose: "Yardım çağrısı: hareket edemeyen işçi cırlar, yuva arkadaşları gelir.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Yuva arkadaşları", "Toprak altında kalan karıncanın titreşimini algılayıp onu kazarak çıkarır.")],
    sources: [doi("10.1126/science.149.3690.1392", "Markl 1965, yaprak kesen karıncalarda cırlama (Science)")],
    synth: syn(4, 0.125, [0.1, 0.75, 1.5, 2.2, 2.9].flatMap((s) => rep(9, 0.045, { t: 0, d: 0.03, f: [42000, 28000], n: 0.45, a: 0.003, r: 0.012 }, s))),
  },
  {
    slug: "termit", name: "Savana termiti", latin: "Macrotermes natalensis", group: "Böcek", habitat: "Afrika savanı", hz: [10, 15, 20], signal: "titreşim", band: true,
    basis: "Bu sayı ses perdesi değil, saniyedeki baş vuruşu sayısıdır.",
    origin: "Rahatsız edilen asker termit başını zemine vurur.", purpose: "Yer altı koridorları boyunca uzun mesafeli alarm.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("İşçi termitler", "Alarmı alınca hızla yuvaya çekilir."), iyi("Diğer askerler", "Titreşimin kaynağına yönelir.")],
    sources: [doi("10.1242/jeb.086991", "Hager ve Kirchner 2013, termitlerde titreşimle haberleşme (J. Exp. Biology)")],
    synth: syn(5, 1, [0.1, 1.7, 3.3].flatMap((s) => rep(17, 1 / 15, { t: 0, d: 0.045, f: [210, 90], h: [1, 0.6, 0.3], n: 0.35, a: 0.001, r: 0.035 }, s)), "Vuruşlar gerçek hızında; her vuruşun tınısı temsilidir."),
  },
  {
    slug: "meyve-sinegi", name: "Meyve sineği", latin: "Drosophila melanogaster", group: "Böcek", habitat: "Olgun meyve", hz: [220, 220, 440],
    basis: "Kur şarkısındaki darbelerin çoğu 220 Hz çevresinde; bir bölümü bunun iki katında.",
    origin: "Erkek tek kanadını titretir: aralıklı darbeler ve uğultudan oluşan kur şarkısı.", purpose: "Dişiyle çiftleşme; şarkı türe özgüdür.",
    human: [1, "bilimsel", "Genetik ve sinirbilimin model canlısı", "Kur şarkısı, davranışın genlerle ve beyinle ilişkisini incelemekte kullanılıyor. Dinlemenin sağlık etkisi yok."],
    affected: [iyi("Dişi sinek", "Şarkı, kendi türünden erkeği tanımasına yardım eder.")],
    sources: [doi("10.1186/1741-7007-11-11", "Arthur 2013, meyve sineği kur şarkılarının analizi (BMC Biology)")],
    synth: syn(4, 1, [0.1, 1.4, 2.7].flatMap((s) => rep(24, 0.035, { t: 0, d: 0.012, f: [220], h: [1, 0.3], a: 0.002, r: 0.006 }, s))),
  },
  {
    slug: "ringa", name: "Atlantik ringası", latin: "Clupea harengus", group: "Deniz canlısı", habitat: "Kuzey Atlantik", hz: [1700, 6000, 22000], band: true,
    basis: "Geniş bantlı tık dizileri 1,7–22 kHz arasına yayılır.",
    origin: "Karın arkasından hava kabarcığı bırakırken hızlı tık dizileri duyulur.", purpose: "İşlevi henüz bilinmiyor; sesler çoğunlukla geceleri çıkarılıyor.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE], affected: [bilgi("Sürüdeki diğer ringalar", "Seslerin sürü içi haberleşmeye yarayıp yaramadığı araştırılıyor.")],
    sources: [doi("10.1098/rsbl.2003.0107", "Wilson 2004, ringaların tık dizileri (Biology Letters)")],
    synth: syn(4, 1, [...rep(38, 0.028, { t: 0, d: 0.008, f: [7000, 4000], n: 0.6, a: 0.0005, r: 0.006 }, 0.2), ...rep(60, 0.022, { t: 0, d: 0.008, f: [9000, 3000], n: 0.6, a: 0.0005, r: 0.006 }, 2.1)]),
  },
  {
    slug: "zurafa", name: "Zürafa", latin: "Giraffa camelopardalis", group: "Memeli", habitat: "Savan", hz: [35, 92, 144],
    origin: "Gece kaydedilen “mırıldanma”: harmonikli, birkaç saniyelik pes ses.", purpose: "İşlevi henüz bilinmiyor; haberleşme olabileceği düşünülüyor.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE], affected: [bilgi("Diğer zürafalar", "Mırıltının iletişime yarayıp yaramadığı henüz gösterilmedi.")],
    sources: [doi("10.1186/s13104-015-1394-3", "Baotic 2015, zürafaların gece mırıltısı (BMC Research Notes)")],
    synth: syn(5.5, 1, [0.2, 2.9].map((t) => ({ t, d: 2.2, f: [88, 95, 92], h: [0.7, 1, 0.8, 0.5, 0.35, 0.2, 0.12], am: [5, 0.15], a: 0.35, r: 0.6 }))),
  },
  {
    slug: "at", name: "At", latin: "Equus caballus", group: "Evcil Hayvan", habitat: "Çayır, çiftlik", hz: [200, 1000, 1000],
    basis: "Kişnemede iki temel ses birlikte duyulur: yaklaşık 200 Hz ve 1.000 Hz’in üstü.",
    origin: "Pes ses ses tellerinden, tiz ses gırtlakta oluşan bir ıslıktan gelir.", purpose: "Tek çağrıda iki bilgi: heyecanın şiddeti ve duygunun olumlu mu olumsuz mu olduğu.",
    human: [1, "bilimsel", "Atın duygusunu sesinden okumak", "Araştırmalar kişnemenin duygu bilgisi taşıdığını gösteriyor; hayvan refahını izlemekte işe yarayabilir."],
    affected: [iyi("Diğer atlar", "Uzaktaki sürü arkadaşını çağırmada kullanılır.")],
    sources: [doi("10.1038/srep09989", "Briefer 2015, kişnemede iki ayrı duygu bilgisi (Scientific Reports)"), doi("10.1016/j.cub.2026.01.004", "2026, kişnemedeki tiz ses bir ıslıktır (Current Biology)")],
    synth: syn(4, 1, [{ t: 0.1, d: 2.4, f: [800, 1500, 1350, 1100, 900, 700], h: [1, 0.3], am: [10, 0.55], a: 0.08, r: 0.6 }, { t: 0.15, d: 2.3, f: [230, 210, 200, 170], g: 0.7, h: [1, 0.7, 0.5, 0.3, 0.2], am: [10, 0.55], n: 0.12, a: 0.15, r: 0.7 }]),
  },
  {
    slug: "supersonus", name: "Supersonus çekirgesi", latin: "Supersonus", group: "Böcek", habitat: "Kolombiya ve Ekvador ormanları", hz: [115000, 150000, 150000], signal: "ultrases",
    basis: "Cinsin üç türü 115, 125 ve 150 kHz’de öter: eklembacaklılarda kayıtlı en tiz çağrı şarkıları.",
    origin: "Küçülmüş ön kanatlarını birbirine sürterek çok güçlü ultrases çıkarır.", purpose: "Erkek dişiyi çağırır.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE], affected: [iyi("Dişi çekirgeler", "Erkeğin yerini ultrasesten bulur.")],
    sources: [doi("10.1371/journal.pone.0098708", "Sarria-S 2014, hiper tiz öten yeni çekirge cinsi (PLOS ONE)")],
    synth: syn(4, 1 / 32, [0.1, 0.9, 1.7, 2.5, 3.3].flatMap((s) => rep(5, 0.07, { t: 0, d: 0.03, f: [150000], a: 0.002, r: 0.012 }, s))),
  },
  {
    slug: "e-coli", name: "Koli basili (E. coli)", latin: "Escherichia coli", group: "Mikroorganizma", habitat: "Bağırsak", hz: [100, 100, 300], signal: "hareket",
    basis: "Ses değil: kamçıların dönme hızı (saniyedeki tur). Motor en çok yaklaşık 300 tur yapar.",
    origin: "Hücre zarındaki döner motorlar kamçıları pervane gibi çevirir; demet olan kamçılar hücreyi iter.", purpose: "Yüzmek: besine doğru, zararlıdan uzağa.",
    human: [1, "bilimsel", "Moleküler motorları anlamak", "Kamçı motoru, hücredeki döner makinelerin incelendiği temel sistemlerden biri. E. coli’nin bazı soyları hastalık yapar."],
    affected: [bilgi("Bakterinin kendisi", "Motor yön değiştirince hücre takla atıp yeni bir yön seçer.")],
    sources: [doi("10.1128/JB.182.10.2793-2801.2000", "Turner 2000, kamçıların gerçek zamanlı görüntüsü (J. Bacteriology)"), doi("10.1073/pnas.0711539105", "Yuan ve Berg 2008, yüksüz kamçı motoru (PNAS)")],
    synth: syn(5, 1, [{ t: 0.05, d: 4.8, f: [98, 104, 96, 101, 100], h: [1, 0.55, 0.3, 0.2, 0.12], am: [23, 0.3], a: 0.4, r: 0.6 }], "Hareketin hızı sese çevrildi; bakteri böyle bir ses çıkarmaz."),
  },
  {
    slug: "vibrio", name: "Vibrio bakterisi", latin: "Vibrio alginolyticus", group: "Mikroorganizma", habitat: "Deniz suyu", hz: [1100, 1100, 1700], signal: "hareket",
    basis: "Ses değil: kamçı motorunun dönme hızı; ortalama 1.100, en çok 1.700 tur/saniye.",
    origin: "Sodyum iyonlarıyla çalışan döner motor tek kamçıyı çevirir.", purpose: "Deniz suyunda hızlı yüzmek.",
    human: [1, "bilimsel", "Çok hızlı bir nanomotor", "E. coli’nin motorundan dört kattan fazla hızlı döndüğü için moleküler motor araştırmalarında inceleniyor."],
    affected: [],
    sources: [doi("10.1038/371752b0", "Magariyama 1994, çok hızlı kamçı dönüşü (Nature)"), doi("10.1128/JB.00720-10", "Vibrio motorunun yapısı (J. Bacteriology)")],
    synth: syn(5, 1, [{ t: 0.05, d: 4.8, f: [1100, 1150, 1700, 1100], h: [1, 0.2], a: 0.5, r: 0.8 }], "Hareketin hızı sese çevrildi; bakteri böyle bir ses çıkarmaz."),
  },
  {
    slug: "halobakteri", name: "Tuz arkesi", latin: "Halobacterium salinarum", group: "Mikroorganizma", habitat: "Tuz gölleri", hz: [18, 23, 28], signal: "hareket",
    basis: "Ses değil: arke kamçısının dönme hızı, saniyede 23 ± 5 tur.",
    origin: "Arkeler bakteri değildir; kamçıları (arkellum) farklı bir motorla döner.", purpose: "Tuzlu suda uygun ortama yüzmek.",
    human: [1, "bilimsel", "Yaşamın üçüncü dalını anlamak", "Arke motorunun dönüşü ve adımları doğrudan gözlendi; yaşamın nasıl çeşitlendiğine ışık tutuyor."], affected: [],
    sources: [doi("10.1038/nmicrobiol.2016.148", "Kinosita 2016, arke kamçısının dönüşü (Nature Microbiology)")],
    synth: syn(5, 4, [{ t: 0.05, d: 4.8, f: [23, 24, 22, 23], h: [1, 0.6, 0.35, 0.2], a: 0.5, r: 0.8 }], "Hareketin hızı sese çevrildi."),
  },
  {
    slug: "klamidomonas", name: "Yeşil alg (Chlamydomonas)", latin: "Chlamydomonas reinhardtii", group: "Mikroorganizma", habitat: "Tatlı su, nemli toprak", hz: [48, 50, 53], signal: "hareket",
    basis: "Ses değil: kamçı vuruş hızı (20 °C’de 48–53 Hz).",
    origin: "Öndeki iki kamçı kurbağalama yüzer gibi vurur.", purpose: "Işığa doğru yüzüp fotosentez yapmak.",
    human: [1, "bilimsel", "Kamçı araştırmalarının model canlısı", "İnsan hücrelerindeki sillere benzeyen yapının nasıl çalıştığını incelemekte kullanılıyor."], affected: [],
    sources: [doi("10.1016/0014-4827(87)90357-0", "Kamiya ve Hasegawa 1987, kamçı vuruş frekansı (Exp. Cell Research)")],
    synth: syn(5, 2, [{ t: 0.05, d: 4.8, f: [50, 52, 49, 50], h: [1, 0.7, 0.4, 0.2], am: [2, 0.35], a: 0.5, r: 0.8 }], "Hareketin hızı sese çevrildi."),
  },
  {
    slug: "terliksi", name: "Terliksi hayvan", latin: "Paramecium", group: "Mikroorganizma", habitat: "Durgun tatlı su", hz: [15, 30, 45], signal: "hareket", band: true,
    basis: "Ses değil: kirpiklerin (sillerin) çoğu saniyede 15–45 kez vurur.",
    origin: "Binlerce sil sırayla vurarak hücre üzerinde dalga oluşturur.", purpose: "Yüzmek ve besini ağza süpürmek.",
    human: [1, "bilimsel", "Sillerin çalışmasını anlamak", "İnsanın solunum yolunu temizleyen siller de aynı temel yapıdadır."], affected: [],
    sources: [doi("10.1039/c4ib00181h", "Paramecium yüzmesi ve sil vuruşları (Integrative Biology)")],
    synth: syn(5, 4, [{ t: 0.05, d: 4.8, f: [28, 34, 30, 26, 32], h: [1, 0.6, 0.4, 0.25], am: [7, 0.55], a: 0.5, r: 0.8 }], "Hareketin hızı sese çevrildi."),
  },

  {
    slug: "tavsan", name: "Tavşan", latin: "Oryctolagus cuniculus", group: "Evcil Hayvan", habitat: "Ev, bahçe", hz: [80, 180, 500],
    origin: "Çoğu zaman sessizdir; ayak yere vurma ve diş gıcırdatma titreşimleri baskın sesleridir.",
    purpose: "Ayağı yere vurmak tehlikeyi haber verir. Diş gıcırdatma rahat da olabilir, ağrı işareti de.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [bilgi("Diğer tavşanlar", "Ayak vuruşu, görünmeyen tehlikeyi titreşimle bildirir."), iyi("Tavşanın kendisi", "Diş sesleri sakinlik ya da rahatsızlığı ele verebilir.")],
    sources: [],
    synth: syn(5, 1, [...rep(4, 0.5, { t: 0.1, d: 0.08, f: [90, 70], g: 0.9, h: [1, 0.5, 0.3], n: 0.2, a: 0.005, r: 0.03 }), { t: 2.2, d: 1.6, f: [180, 160], h: [1, 0.4], n: 0.3, am: [12, 0.5], a: 0.2, r: 0.3 }]),
  },
  {
    slug: "tavuk", name: "Tavuk", latin: "Gallus gallus domesticus", group: "Evcil Hayvan", habitat: "Kümes, bahçe", hz: [400, 900, 2000],
    origin: "Kısa, alçalan kesikli gıdaklamalar; yumurtlama sonrası gıdaklama özellikle uzundur.",
    purpose: "Sürüye haber verme ve bireyleri bir arada tutma. Horoz ötüşü gün doğumuyla sınırlı değildir.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Sürüdeki tavuklar", "Gıdaklama sürüyü yiyecek ya da tehlikeye yöneltir.")],
    sources: [],
    synth: syn(5, 1, [...rep(6, 0.45, { t: 0.1, d: 0.25, f: [1000, 800, 550], h: [1, 0.5, 0.2], n: 0.15, a: 0.02, r: 0.08 })]),
  },
  {
    slug: "muhabbet-kusu", name: "Muhabbet kuşu", latin: "Melopsittacus undulatus", group: "Evcil Hayvan", habitat: "Ev kafesi, sürü", hz: [1500, 2500, 6000],
    origin: "Hızlı cıvıltı ve geveleme; erkekler ses taklidiyle öğrenir.",
    purpose: "Sürü içinde iletişim ve eş seçimi. Konuşma taklidi, anlam taşıdığını göstermez.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [iyi("Sürü arkadaşları", "Cıvıltı sürünün bir arada kalmasını sağlar.")],
    sources: [],
    synth: syn(5, 1, [...rep(8, 0.32, { t: 0.1, d: 0.12, f: [1800, 2600, 2200], h: [1, 0.4], a: 0.01, r: 0.05 })]),
  },
  {
    slug: "suriye-hamsteri", name: "Suriye hamsteri", latin: "Mesocricetus auratus", group: "Evcil Hayvan", habitat: "Ev kafesi", hz: [800, 3000, 9000],
    origin: "Kısa tiz ciyaklamalar; rahatsızlıkta tıslama ve ciyaklama birlikte duyulur.",
    purpose: "Tehlike ve rahatsızlığı bildirme. Korkmuş hamster ısırmadan önce ses çıkarır.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [bilgi("Hamsterin kendisi", "Ciyaklama, tutulmaktan hoşlanılmadığının işareti olabilir.")],
    sources: [],
    synth: syn(5, 1, [...rep(5, 0.5, { t: 0.1, d: 0.15, f: [2200, 3400, 2600], h: [1, 0.4], a: 0.01, r: 0.05 })]),
  },
  {
    slug: "japon-baligi", name: "Japon balığı", latin: "Carassius auratus", group: "Balık", habitat: "Akvaryum, durgun su", hz: [80, 220, 900],
    origin: "Düşük frekanslı homurtu ve tıkırtılar; yüzme kesesi sesi güçlendirir.",
    purpose: "Beslenme sırasında ve sürü içinde kısa sesler. Akvaryumda cam tıkırtısı da duyulabilir.",
    human: [0, "yok", "Kanıtlanmış bir faydası yok", NONE],
    affected: [bilgi("Sürüdeki balıklar", "Kısa düşük sesler yakınlık ve beslenme anını bildirir.")],
    sources: [],
    synth: syn(5, 1, [...rep(5, 0.6, { t: 0.1, d: 0.18, f: [220, 160], h: [1, 0.6, 0.3], n: 0.25, a: 0.02, r: 0.06 })]),
  },
];

/** İlk arşivdeki bazı kayıtların ölçtüğü şey ses değil. */
const SIGNALS: Record<string, [Signal, string]> = {
  "esek-cicegi": ["algı", "Çiçek ses çıkarmaz; arı sesinin bu bandında titreşir."],
  misir: ["algı", "Kök bu bandı algılayıp sese doğru büyüyor."],
  "ekmek-mayasi": ["hareket", "Ses değil: hücre duvarının nanometrelik salınımı."],
  domates: ["ultrases", ""],
  "cuce-yarasa": ["ultrases", ""],
  "ev-faresi": ["ultrases", ""],
  "toprak-bombusu": ["titreşim", ""],
};

export const seed: OrganismInput[] = rows.map(({ hz, human, ...r }) => {
  const m = (media as unknown as Record<string, Pick<OrganismInput, "image" | "thumb" | "imageCredit" | "imagePage" | "recording">>)[r.slug];
  const [signal, basis] = SIGNALS[r.slug] ?? [r.signal ?? "ses", r.basis ?? ""];
  return { ...r, signal, basis, band: r.band ?? false, min: hz[0], peak: hz[1], max: hz[2], humanLevel: human[0], humanPath: human[1], humanTitle: human[2], humanText: human[3], ...m };
});
