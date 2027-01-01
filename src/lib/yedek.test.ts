import { beforeEach, describe, expect, it, vi } from "vitest";
import { YEREL_VERI_BAZLARI, yerelHesapYaz } from "./mode";
import { DOKUM_UYARI, KAPSAM_ONAY_ISTE, KAPSAM_YAZILACAK, ICERIGI_GOSTER_METNI, KAPSAM_ANLADIM_METNI, VAZGEC_METNI, YEDEK_BILGI_ID, YEDEK_DOKUM_UYARI_ID, YEDEK_DOSYASI_SEC_ETIKETI, YEDEK_HATA_ID, YEDEK_KAPSAM_UYARI_ID, YEDEK_BOLUM_ACIKLAMASI, YEDEK_OKUNAMADI_METNI, YEDEK_YUKLENDI_METNI, YEDEGI_INDIR_METNI, YEDEKTEN_YUKLE_METNI, YUKLEME_ONIZLEME_BASLIGI, ayarDokumBasligi, ayarSatirMetinleri, bolumEtiketi, yedekOzetiSatiri, dokumUyariParagrafi, kapsamUyariMetni, tarihMetni, yuklemeDugmeBasligi, yuklemeDugmeMetni, yuklemeOnizlemeSatiri, yedekMetni, yedekOnizleme, yedekOzetMetni, yedekOzeti, yedekTopla, yedekYukle, type Yedek, type YedekOzeti } from "./yedek";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
});

beforeEach(() => {
  store.clear();
  yerelHesapYaz({ name: "A", email: "a@ornek.com", guest: false });
});

describe("yedekTopla", () => {
  it("oturum kapsamındaki verileri toplar, hesap defterini ve şifre özetlerini içermez", () => {
    store.set("tinios-yerel-notlar:a@ornek.com", JSON.stringify([{ id: 1, body: "not" }]));
    store.set("tinios-hesaplar", JSON.stringify({ "a@ornek.com": { name: "A", salt: "tuz", hash: "cok-gizli-ozet" } }));
    const y = yedekTopla();
    expect(y.uygulama).toBe("tinios");
    expect(y.kapsam).toBe("a@ornek.com");
    expect(JSON.stringify(y)).not.toContain("cok-gizli-ozet");
    expect(JSON.stringify(y)).not.toContain("tinios-hesaplar");
    expect((y.veriler["tinios-yerel-notlar"] as { body: string }[])[0].body).toBe("not");
  });

  it("başka kapsamın verisini toplamaz", () => {
    store.set("tinios-yerel-notlar:b@ornek.com", JSON.stringify([{ id: 2, body: "b notu" }]));
    const y = yedekTopla();
    expect(y.veriler["tinios-yerel-notlar"]).toBeUndefined();
  });
});

describe("yedekYukle", () => {
  it("yedeği geçerli oturumun kapsamına yazar", () => {
    const yedek = {
      uygulama: "tinios",
      surum: 1,
      disariAktarildi: "2026-01-01T00:00:00.000Z",
      kapsam: "baska@ornek.com",
      veriler: { "tinios-yerel-notlar": [{ id: 9, body: "taşınan" }], "tinios-ayar": { wallpaper: "okyanus" } },
    };
    const r = yedekYukle(yedek);
    expect(r.ok).toBe(true);
    expect(JSON.parse(store.get("tinios-yerel-notlar:a@ornek.com") ?? "[]")[0].body).toBe("taşınan");
    expect(JSON.parse(store.get("tinios-ayar") ?? "{}").wallpaper).toBe("okyanus");
  });

  it("bozuk yedekte hiçbir şey yazmaz", () => {
    store.set("tinios-yerel-notlar:a@ornek.com", JSON.stringify([{ id: 1, body: "eski" }]));
    expect(yedekYukle({ uygulama: "baska-uygulama", veriler: {} }).ok).toBe(false);
    expect(yedekYukle({ uygulama: "tinios", veriler: { "tinios-yerel-notlar": { degil: "liste" } } }).ok).toBe(false);
    expect(JSON.parse(store.get("tinios-yerel-notlar:a@ornek.com") ?? "[]")[0].body).toBe("eski");
  });

  it("bilinmeyen anahtarları görmezden gelir", () => {
    const r = yedekYukle({ uygulama: "tinios", veriler: { "tinios-hesaplar": { x: 1 }, "tinios-yerel-favoriler": [] } });
    expect(r.ok).toBe(true);
    expect(store.has("tinios-hesaplar")).toBe(false);
  });
});

describe("nesne anahtarları (dinleme sayaçları, avcı puanı)", () => {
  it("yedekTopla dinleme ve puan nesnelerini de toplar", () => {
    store.set("tinios-dinleme", JSON.stringify({ "grus-grus": 4 }));
    store.set("tinios-avci-puan", JSON.stringify({ dogru: 7, yanlis: 2, seri: 3, enIyi: 5 }));
    const y = yedekTopla();
    expect(y.veriler["tinios-dinleme"]).toEqual({ "grus-grus": 4 });
    expect((y.veriler["tinios-avci-puan"] as { dogru: number }).dogru).toBe(7);
  });

  it("yedekYukle nesneleri yazar; bozuk nesnede hiçbir şey yazmaz", () => {
    const ok = yedekYukle({
      uygulama: "tinios",
      veriler: { "tinios-dinleme": { "grus-grus": 2 }, "tinios-avci-puan": { dogru: 1, yanlis: 0, seri: 1, enIyi: 1 } },
    });
    expect(ok.ok).toBe(true);
    expect(JSON.parse(store.get("tinios-dinleme") ?? "{}")).toEqual({ "grus-grus": 2 });

    store.set("tinios-yerel-notlar:a@ornek.com", JSON.stringify([{ id: 1, body: "eski" }]));
    const bozuk = yedekYukle({
      uygulama: "tinios",
      veriler: { "tinios-yerel-notlar": [{ id: 2, body: "yeni" }], "tinios-dinleme": ["liste-olamaz"] },
    });
    expect(bozuk.ok).toBe(false);
    expect(JSON.parse(store.get("tinios-yerel-notlar:a@ornek.com") ?? "[]")[0].body).toBe("eski");
    expect(JSON.parse(store.get("tinios-dinleme") ?? "{}")).toEqual({ "grus-grus": 2 });
  });
});

describe("hazır bant tercihi yedeği", () => {
  it("yedekTopla tinios-ayar içindeki tercihi toplar", () => {
    store.set("tinios-ayar", JSON.stringify({ tema: "koyu", hazirBant: true }));
    const y = yedekTopla();
    expect((y.veriler["tinios-ayar"] as { hazirBant: boolean }).hazirBant).toBe(true);
  });

  it("yedekYukle tercihi yazar; bozuk tipte hiçbir şey yazmaz", () => {
    const ok = yedekYukle({ uygulama: "tinios", veriler: { "tinios-ayar": { hazirBant: true } } });
    expect(ok.ok).toBe(true);
    expect(JSON.parse(store.get("tinios-ayar") ?? "{}").hazirBant).toBe(true);

    store.set("tinios-yerel-notlar:a@ornek.com", JSON.stringify([{ id: 1, body: "eski" }]));
    const bozuk = yedekYukle({
      uygulama: "tinios",
      veriler: { "tinios-yerel-notlar": [{ id: 2, body: "yeni" }], "tinios-ayar": { hazirBant: "evet" } },
    });
    expect(bozuk.ok).toBe(false);
    expect(JSON.parse(store.get("tinios-yerel-notlar:a@ornek.com") ?? "[]")[0].body).toBe("eski");
    expect(JSON.parse(store.get("tinios-ayar") ?? "{}").hazirBant).toBe(true);
  });
});

describe("yedekOzeti", () => {
  it("bölüm ve liste kayıt sayılarını, ayar ve hazır bant durumunu özetler", () => {
    store.set("tinios-yerel-notlar:a@ornek.com", JSON.stringify([{ id: 1 }, { id: 2 }]));
    store.set("tinios-yerel-favoriler:a@ornek.com", JSON.stringify([{ id: 3 }]));
    store.set("tinios-ayar", JSON.stringify({ tema: "koyu", hazirBant: false, rozetSesOnay: true, rozetSesKisa: false, dokumHatirla: true }));
    store.set("tinios-dinleme", JSON.stringify({ "grus-grus": 2 }));
    const ozet = yedekOzeti(yedekTopla());
    expect(ozet.bolumSayisi).toBe(4);
    expect(ozet.listeKayitSayisi).toBe(3);
    expect(ozet.ayarVar).toBe(true);
    expect(ozet.ayarAlanSayisi).toBe(5);
    expect(ozet.ayarAlanlari).toEqual(["tema", "hazirBant", "rozetSesOnay", "rozetSesKisa", "dokumHatirla"]);
    expect(ozet.ayarDegerleri).toEqual({ tema: "koyu", hazirBant: false, rozetSesOnay: true, rozetSesKisa: false, dokumHatirla: true });
    expect(ozet.dokumHatirla).toBe(true);
    expect(ozet.hazirBant).toBe(false);
    expect(ozet.sesliOnay).toBe(true);
    expect(ozet.sesliKisa).toBe(false);
    expect(ozet.ekNesneler).toContain("tinios-dinleme");
    expect(ozet.kapsam).toBe("a@ornek.com");
    expect(typeof ozet.disariAktarildi).toBe("string");
    expect(ozet.bolumler).toEqual([
      { anahtar: "tinios-yerel-notlar", kayit: 2 },
      { anahtar: "tinios-yerel-favoriler", kayit: 1 },
    ]);
  });

  it("ayar yoksa hazır bant null olur", () => {
    const ozet = yedekOzeti(yedekTopla());
    expect(ozet.ayarVar).toBe(false);
    expect(ozet.hazirBant).toBeNull();
    const bos = yedekOzeti({ uygulama: "tinios", surum: 1, disariAktarildi: "", kapsam: "", veriler: {} });
    expect(bos.disariAktarildi).toBeNull();
    expect(bos.kapsam).toBeNull();
    expect(bos.sesliOnay).toBeNull();
    expect(bos.sesliKisa).toBeNull();
    expect(bos.ayarAlanSayisi).toBe(0);
    expect(bos.ayarAlanlari).toEqual([]);
    expect(bos.ayarDegerleri).toEqual({});
    expect(bos.dokumHatirla).toBeNull();
    expect(bos.dokumAcik).toBeNull();
  });
});

describe("yedekOnizleme", () => {
  it("geçerli dosyayı yazmadan özetler", () => {
    store.set("tinios-yerel-notlar:a@ornek.com", JSON.stringify([{ id: 1, body: "eski" }]));
    const r = yedekOnizleme({
      uygulama: "tinios",
      disariAktarildi: "2026-02-03T04:05:00.000Z",
      kapsam: "baska@ornek.com",
      veriler: {
        "tinios-yerel-notlar": [{ id: 2 }, { id: 3 }],
        "tinios-yerel-olcumler": [{ id: 4 }],
        "tinios-ayar": { hazirBant: true, rozetSesOnay: false, rozetSesKisa: true, dokumHatirla: false },
      },
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.ozet.bolumSayisi).toBe(3);
      expect(r.ozet.listeKayitSayisi).toBe(3);
      expect(r.ozet.bolumler).toEqual([
        { anahtar: "tinios-yerel-notlar", kayit: 2 },
        { anahtar: "tinios-yerel-olcumler", kayit: 1 },
      ]);
      expect(r.ozet.hazirBant).toBe(true);
      expect(r.ozet.sesliOnay).toBe(false);
      expect(r.ozet.sesliKisa).toBe(true);
      expect(r.ozet.ayarAlanSayisi).toBe(4);
      expect(r.ozet.ayarAlanlari).toEqual(["hazirBant", "rozetSesOnay", "rozetSesKisa", "dokumHatirla"]);
      expect(r.ozet.dokumHatirla).toBe(false);
      expect(r.ozet.ayarDegerleri.rozetSesKisa).toBe(true);
      expect(r.ozet.disariAktarildi).toBe("2026-02-03T04:05:00.000Z");
      expect(r.ozet.kapsam).toBe("baska@ornek.com");
    }
    expect(JSON.parse(store.get("tinios-yerel-notlar:a@ornek.com") ?? "[]")[0].body).toBe("eski");
    expect(store.has("tinios-ayar")).toBe(false);
  });

  it("bozuk dosyayı yazmadan reddeder", () => {
    const r = yedekOnizleme({ uygulama: "tinios", veriler: { "tinios-ayar": { hazirBant: "evet" } } });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("hazır bant");
    const r2 = yedekOnizleme({ uygulama: "tinios", veriler: { "tinios-ayar": { rozetSesKisa: "evet" } } });
    expect(r2.ok).toBe(false);
    if (!r2.ok) expect(r2.error).toContain("sesli onay");
    expect(store.has("tinios-ayar")).toBe(false);
  });
});

describe("döküm seçimi yedeği", () => {
  it("toplar, özetler ve geri yükler; bozuk değerde yazmaz", () => {
    store.set("tinios-dokum-acik", "0");
    const y = yedekTopla();
    expect(y.veriler["tinios-dokum-acik"]).toBe("0");
    expect(yedekOzeti(y).dokumAcik).toBe(false);

    const ok = yedekYukle({ uygulama: "tinios", veriler: { "tinios-dokum-acik": "1" } });
    expect(ok.ok).toBe(true);
    expect(store.get("tinios-dokum-acik")).toBe("1");

    const bozuk = yedekOnizleme({ uygulama: "tinios", veriler: { "tinios-dokum-acik": "evet", "tinios-yerel-notlar": [{ id: 1 }] } });
    expect(bozuk.ok).toBe(false);
    if (!bozuk.ok) expect(bozuk.error).toContain("döküm seçimi");
    expect(store.get("tinios-dokum-acik")).toBe("1");
    expect(store.has("tinios-yerel-notlar:a@ornek.com")).toBe(false);
  });
});

describe("yedekOzetMetni", () => {
  const bos: YedekOzeti = { disariAktarildi: null, kapsam: null, bolumSayisi: 0, listeKayitSayisi: 0, bolumler: [], ayarVar: false, ayarAlanSayisi: 0, ayarAlanlari: [], ayarDegerleri: {}, hazirBant: null, sesliOnay: null, sesliKisa: null, dokumHatirla: null, dokumAcik: null, ekNesneler: [] };

  it("boş yedekte veri görünmediğini söyler", () => {
    expect(yedekOzetMetni(bos)).toBe("Yedekte aktarılacak veri görünmüyor.");
  });

  it("bölümleri, döküm seçimini, ekleri ve ayar durumlarını tek cümlede verir", () => {
    const dolu: YedekOzeti = { ...bos, bolumSayisi: 2, listeKayitSayisi: 5, bolumler: [{ anahtar: "tinios-yerel-notlar", kayit: 3 }, { anahtar: "bilinmeyen", kayit: 2 }], ayarVar: true, ayarAlanSayisi: 3, hazirBant: true, sesliOnay: false, dokumHatirla: true, dokumAcik: false, ekNesneler: ["sayac"] };
    expect(yedekOzetMetni(dolu)).toBe("2 bölümde 5 liste kaydı (Notlar: 3 · bilinmeyen: 2 · Döküm seçimi: kapalı), dinleme sayaçları ve Avcı puanı dahil. Ayarlar: dahil (3 alan, hazır bant tercihi açık). Sesli onay: kapalı. Döküm hafızası kalıcı: açık.");
  });

  it("ayar var ama hazır bant yoksa yalnız alan sayısını yazar; kısa onay ve açık dökümü ekler", () => {
    const m = yedekOzetMetni({ ...bos, bolumSayisi: 1, listeKayitSayisi: 2, bolumler: [{ anahtar: "tinios-olaylar", kayit: 2 }], ayarVar: true, sesliKisa: true, dokumAcik: true });
    expect(m).toBe("1 bölümde 2 liste kaydı (Hareket günlüğü: 2 · Döküm seçimi: açık). Ayarlar: dahil (0 alan). Kısa sesli onay: açık.");
  });

  it("bölüm listesi boşsa parantez kurmaz", () => {
    expect(yedekOzetMetni({ ...bos, bolumSayisi: 1 })).toBe("1 bölümde 0 liste kaydı. Ayarlar: yok.");
  });

  it("döküm seçimi yoksa bölüm listesinde anmaz", () => {
    const m = yedekOzetMetni({ ...bos, bolumSayisi: 1, listeKayitSayisi: 1, bolumler: [{ anahtar: "tinios-yerel-favoriler", kayit: 1 }] });
    expect(m).toBe("1 bölümde 1 liste kaydı (Favoriler: 1). Ayarlar: yok.");
  });
});

describe("kapsamUyariMetni", () => {
  it("kapsamları paragraf olarak yazar, kapsam yoksa bilinmiyor der", () => {
    expect(kapsamUyariMetni("b@ornek.com", "a@ornek.com")).toBe("Bu yedek farklı bir kapsama ait (b@ornek.com). Yüklenirse verileri bu hesabın kapsamına (a@ornek.com) yazılır.");
    expect(kapsamUyariMetni(null, "misafir")).toBe("Bu yedek farklı bir kapsama ait (bilinmiyor). Yüklenirse verileri bu hesabın kapsamına (misafir) yazılır.");
  });
});

describe("yuklemeDugmeBasligi", () => {
  it("uyarı yoksa başlık vermez", () => {
    expect(yuklemeDugmeBasligi(false, false, false)).toBeUndefined();
  });

  it("kapsam ve döküm uyarılarını · ile birleştirir", () => {
    expect(yuklemeDugmeBasligi(true, false, false)).toBe(KAPSAM_ONAY_ISTE);
    expect(yuklemeDugmeBasligi(true, true, false)).toBe(KAPSAM_YAZILACAK);
    expect(yuklemeDugmeBasligi(false, false, true)).toBe(DOKUM_UYARI);
    expect(yuklemeDugmeBasligi(true, true, true)).toBe(`${KAPSAM_YAZILACAK} · ${DOKUM_UYARI}`);
  });
});

describe("tarihMetni", () => {
  it("null ve çözülemeyen değeri olduğu gibi verir", () => {
    expect(tarihMetni(null)).toBe("bilinmiyor");
    expect(tarihMetni("tarih-degil")).toBe("tarih-degil");
  });
});

describe("dokumUyariParagrafi", () => {
  it("paragrafı tek metin olarak kurar", () => {
    expect(dokumUyariParagrafi()).toBe(`Bu yedekte döküm seçimi var. ${DOKUM_UYARI}.`);
    expect(dokumUyariParagrafi()).toContain("yalnızca oturumda hatırlanır");
  });
});

describe("yuklemeOnizlemeSatiri", () => {
  const bos: YedekOzeti = { disariAktarildi: null, kapsam: null, bolumSayisi: 0, listeKayitSayisi: 0, bolumler: [], ayarVar: false, ayarAlanSayisi: 0, ayarAlanlari: [], ayarDegerleri: {}, hazirBant: null, sesliOnay: null, sesliKisa: null, dokumHatirla: null, dokumAcik: null, ekNesneler: [] };

  it("adı, tarihi, kapsamı ve özeti tek satırda birleştirir", () => {
    expect(yuklemeOnizlemeSatiri("yedek.json", bos)).toBe("yedek.json — Tarih: bilinmiyor · Kapsam: bilinmiyor — Yedekte aktarılacak veri görünmüyor.");
    expect(yuklemeOnizlemeSatiri("yedek.json", { ...bos, kapsam: "b@ornek.com", bolumSayisi: 1, listeKayitSayisi: 1, bolumler: [{ anahtar: "tinios-yerel-favoriler", kayit: 1 }] })).toBe("yedek.json — Tarih: bilinmiyor · Kapsam: b@ornek.com — 1 bölümde 1 liste kaydı (Favoriler: 1). Ayarlar: yok.");
  });
});

describe("bolumEtiketi", () => {
  it("tüm yerel veri bölümlerinin etiketi vardır, bilinmeyen anahtar olduğu gibi kalır", () => {
    for (const baz of YEREL_VERI_BAZLARI) expect(bolumEtiketi(baz)).not.toBe(baz);
    expect(bolumEtiketi("bilinmeyen-anahtar")).toBe("bilinmeyen-anahtar");
  });

  it("indirilen metinden geri okunan yedek aynı özeti verir", () => {
    store.set("tinios-yerel-notlar:a@ornek.com", JSON.stringify([{ id: 1, body: "x" }]));
    const y = yedekTopla();
    const geri = JSON.parse(yedekMetni(y)) as Yedek;
    expect(yedekOzetMetni(yedekOzeti(geri))).toBe(yedekOzetMetni(yedekOzeti(y)));
    expect(yedekOzetMetni(yedekOzeti(y))).toContain("Notlar: 1");
  });
});

describe("yuklemeDugmeMetni", () => {
  it("kapsam uyumuna göre metni seçer", () => {
    expect(yuklemeDugmeMetni(false)).toBe("Yedeği yükle");
    expect(yuklemeDugmeMetni(true)).toBe("Bu hesaba yükle");
  });
});

describe("ayarSatirMetinleri", () => {
  const duvarlar = { orman: "Orman", ozel: "Özel" };

  it("alanları etiket ve bilinen değerleriyle tek tek yazar", () => {
    expect(ayarSatirMetinleri(["wallpaper", "tema", "hazirBant", "calm", "bilinmeyen"], { wallpaper: "orman", tema: "koyu", hazirBant: true, calm: false }, duvarlar))
      .toEqual(["Duvar kağıdı: Orman", "Tema: Koyu", "Hazır bant: açık", "Hareketi azalt: kapalı", "bilinmeyen"]);
  });

  it("tema açık ve bilinmeyen duvar değerini olduğu gibi yazar, değeri olmayan alanı yalnız etiketler", () => {
    expect(ayarSatirMetinleri(["tema", "wallpaper", "boot"], { tema: "acik", wallpaper: "dalga" }, duvarlar))
      .toEqual(["Tema: Açık", "Duvar kağıdı: dalga", "Açılış ekranı"]);
  });
});

describe("ayarDokumBasligi", () => {
  it("alan sayısıyla başlığı kurar", () => {
    expect(ayarDokumBasligi(0)).toBe("Ayar alanları (0)");
    expect(ayarDokumBasligi(3)).toBe("Ayar alanları (3)");
  });
});

describe("yedek araç sabitleri", () => {
  it("düğme ve etiket metinleri sabittir", () => {
    expect(ICERIGI_GOSTER_METNI).toBe("İçeriği göster");
    expect(YEDEGI_INDIR_METNI).toBe("Yedeği indir");
    expect(YEDEKTEN_YUKLE_METNI).toBe("Yedekten yükle");
    expect(YEDEK_DOSYASI_SEC_ETIKETI).toBe("Yedek dosyası seç");
    expect(VAZGEC_METNI).toBe("Vazgeç");
    expect(YEDEK_YUKLENDI_METNI).toBe("Yedek yüklendi; sayfa yenileniyor…");
    expect(YEDEK_OKUNAMADI_METNI).toBe("Yedek dosyası okunamadı (geçerli bir JSON değil).");
    expect(YEDEK_BOLUM_ACIKLAMASI).toContain("yalnızca bu tarayıcıda saklanır");
    expect(YEDEK_BOLUM_ACIKLAMASI).toContain("yedeğe girmez");
    expect(YUKLEME_ONIZLEME_BASLIGI).toBe("Yükleme önizlemesi:");
    expect(KAPSAM_ANLADIM_METNI).toBe("Farklı kapsama ait olduğunu anladım");
  });

  it("ileti kimlikleri sabittir", () => {
    expect(YEDEK_HATA_ID).toBe("yedek-hata");
    expect(YEDEK_BILGI_ID).toBe("yedek-bilgi");
    expect(YEDEK_DOKUM_UYARI_ID).toBe("yedek-dokum-uyarisi");
    expect(YEDEK_KAPSAM_UYARI_ID).toBe("yedek-kapsam-uyarisi");
  });

  it("özet satırı önekiyle kurulur", () => {
    const bos: YedekOzeti = { disariAktarildi: null, kapsam: null, bolumSayisi: 0, listeKayitSayisi: 0, bolumler: [], ayarVar: false, ayarAlanSayisi: 0, ayarAlanlari: [], ayarDegerleri: {}, hazirBant: null, sesliOnay: null, sesliKisa: null, dokumHatirla: null, dokumAcik: null, ekNesneler: [] };
    expect(yedekOzetiSatiri(bos)).toBe("Yedek özeti: Yedekte aktarılacak veri görünmüyor.");
  });
});
