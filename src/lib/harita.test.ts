import { describe, expect, it } from "vitest";
import { F_MAX, F_MIN, ZONES, toPos } from "./freq";
import { HAZIR_ARALIKLAR, INSAN_KULAGI_ARALIGI, aralikAyristir, aralikAyni, aralikBasligi, aralikDaralt, aralikDegeri, aralikGenislet, aralikIci, aralikKenari, aralikMetni, aralikSagiDaralt, aralikSagiGenislet, aralikOrani, ayarDugmeEtiketi, aralikSayiMetni, aralikSayisi, aralikSecildiMetni, aralikTemizlendiMetni, aralikSoluDaralt, aralikSoluGenislet, bantAralikAdi, bantSayisi, BOS_FAVORI_METNI, BOS_LISTE_METNI, CANLI_EKLE_METNI, SUZGEC_TEMIZLE_METNI, ARA_ETIKETI, BAGLANTI_KOPYALA_METNI, ARALIK_DUYURU_GECIKMESI_MS, ARA_IPUCU_METNI, ayarTekrarCarpani, ayarTekrarGecikmesi, OZET_ROZET_SURESI_MS, CETVEL_ISARETLERI, bosListeMetni, dinlemeSayacMetni, satirAcEtiketi, hazirDugmeStili, sesEtiketi, GRUP_ETIKETI, GRUP_TUM_METNI, SIRALAMA_ETIKETI, SIRALAMA_SECENEKLERI, noktaBasligi, noktaEtiketi, noktaSecimDuyurusu, noktaSinifi, BANT_SECIM_ETIKETI, BANT_SECIM_TUM_METNI, HARITA_DUGME_METNI, HARITA_GRUP_ETIKETI, HAZIRDA_BANDI_SEC_METNI, YALNIZCA_FAVORILER_METNI, bantIzgarasiBasligi, bantIzgarasiEtiketi, bantSecimMetni, HARITA_SURUKLE_IPUCU_METNI, HARITADA_GOSTER_ETIKETI, HARITADA_GOSTER_METNI, OZET_KAPAT_BASLIGI, OZET_KAPAT_ETIKETI, SURUKLEME_IPUCU_KAPAT_BASLIGI, SURUKLEME_IPUCU_KAPAT_ETIKETI, ayarDugmeMetni, bantIpucuMetni, canliHaritaEtiketi, cipBasligi, cipEtiketi, cipMetni, hzIpucuMetni, sinirGirdiEtiketi, sinirMetni, haritaKonumlari, hazirAralik, hazirAralikAnahtari, hazirDugmeBasligi, hazirDugmeEtiketi, ozetRozetMetni } from "./harita";

describe("haritaKonumlari", () => {
  it("uç değerler cetvelin uçlarına oturur, sıra korunur", () => {
    const r = haritaKonumlari([
      { slug: "tiz", peak: F_MAX },
      { slug: "pes", peak: F_MIN },
      { slug: "orta", peak: 1000 },
    ]);
    expect(r.map((x) => x.slug)).toEqual(["pes", "orta", "tiz"]);
    expect(r[0].yuzde).toBe(0);
    expect(r[2].yuzde).toBe(100);
    expect(r[1].yuzde).toBeCloseTo(toPos(1000) * 100, 2);
  });

  it("geçersiz zirveleri atlar", () => {
    expect(haritaKonumlari([{ slug: "x", peak: 0 }, { slug: "y", peak: Number.NaN }])).toEqual([]);
  });
});

describe("aralikIci", () => {
  it("aralık sınırlarını kapsar, yoksa her şeyi geçirir", () => {
    expect(aralikIci(100, null)).toBe(true);
    expect(aralikIci(100, [50, 150])).toBe(true);
    expect(aralikIci(50, [50, 150])).toBe(true);
    expect(aralikIci(150, [50, 150])).toBe(true);
    expect(aralikIci(49, [50, 150])).toBe(false);
    expect(aralikIci(151, [50, 150])).toBe(false);
  });
});

describe("aralik bağlantısı", () => {
  it("metne çevirir ve geri çözer", () => {
    expect(aralikMetni([20, 20000])).toBe("20-20000");
    expect(aralikMetni([20000, 20])).toBe("20-20000");
    expect(aralikAyristir("20-20000")).toEqual([20, 20000]);
    expect(aralikAyristir("20000-20")).toEqual([20, 20000]);
    expect(aralikAyristir("1,5-2")).toEqual([1.5, 2]);
  });

  it("geçersiz değerlerde null döner", () => {
    expect(aralikMetni(null)).toBeNull();
    expect(aralikMetni([0, 100])).toBeNull();
    expect(aralikAyristir(null)).toBeNull();
    expect(aralikAyristir("")).toBeNull();
    expect(aralikAyristir("abc")).toBeNull();
    expect(aralikAyristir("20")).toBeNull();
    expect(aralikAyristir("-5-10")).toBeNull();
  });
});

describe("aralik daralt/genislet", () => {
  it("logaritmik merkez çevresinde simetrik ölçekler", () => {
    const dar = aralikDaralt([100, 10000])!;
    expect(Math.sqrt(dar[0] * dar[1])).toBeCloseTo(1000, 6);
    expect(dar[1] / dar[0]).toBeCloseTo(Math.pow(100, 0.8), 6);
    const gen = aralikGenislet([100, 10000])!;
    expect(Math.sqrt(gen[0] * gen[1])).toBeCloseTo(1000, 6);
    expect(gen[1] / gen[0]).toBeCloseTo(Math.pow(100, 1.25), 6);
  });

  it("cetvel sınırlarına kıstırır, tek noktayı genişletebilir", () => {
    expect(aralikGenislet([7, 1300000])).toEqual([7, 1300000]);
    const nokta = aralikGenislet([1000, 1000])!;
    expect(nokta[0]).toBeLessThan(1000);
    expect(nokta[1]).toBeGreaterThan(1000);
    expect(aralikDaralt([1000, 1000])).toEqual([1000, 1000]);
  });

  it("geçersiz aralıkta null döner", () => {
    expect(aralikDaralt(null)).toBeNull();
    expect(aralikGenislet([0, 100])).toBeNull();
  });
});

describe("aralik kenarlari", () => {
  it("her kenarı ayrı ayrı kaydırır", () => {
    expect(aralikSoluGenislet([100, 10000])).toEqual([80, 10000]);
    expect(aralikSoluDaralt([100, 10000])).toEqual([125, 10000]);
    expect(aralikSagiDaralt([100, 10000])).toEqual([100, 8000]);
    expect(aralikSagiGenislet([100, 10000])).toEqual([100, 12500]);
    expect(aralikKenari([100, 10000], "sol", 2)).toEqual([200, 10000]);
  });

  it("cetvele ve öbür kenara kıstırır", () => {
    expect(aralikSoluGenislet([7, 100])).toEqual([7, 100]);
    expect(aralikSagiGenislet([100, 1300000])).toEqual([100, 1300000]);
    expect(aralikSoluDaralt([9000, 10000])).toEqual([10000, 10000]);
    expect(aralikSagiDaralt([1000, 1100])).toEqual([1000, 1000]);
  });

  it("geçersiz aralıkta null döner", () => {
    expect(aralikKenari(null, "sol", 0.8)).toBeNull();
    expect(aralikSagiGenislet([0, 100])).toBeNull();
  });
});

describe("aralik sayi yazimi", () => {
  it("yazılan değeri çözer, geçersizde null döner", () => {
    expect(aralikDegeri("20")).toBe(20);
    expect(aralikDegeri(" 1,5 ")).toBe(1.5);
    expect(aralikDegeri("1300000")).toBe(1300000);
    expect(aralikDegeri("20k")).toBe(20000);
    expect(aralikDegeri("20 khz")).toBe(20000);
    expect(aralikDegeri("20hz")).toBe(20);
    expect(aralikDegeri("2M")).toBe(2000000);
    expect(aralikDegeri("20x")).toBeNull();
    expect(aralikDegeri("abc")).toBeNull();
    expect(aralikDegeri("0")).toBeNull();
    expect(aralikDegeri("-5")).toBeNull();
    expect(aralikDegeri("")).toBeNull();
  });

  it("sayı metni cetvelle kıstırır", () => {
    expect(aralikSayiMetni(20)).toBe("20");
    expect(aralikSayiMetni(1.5)).toBe("7");
    expect(aralikSayiMetni(99999999)).toBe("1300000");
    expect(aralikSayiMetni(Number.NaN)).toBe("");
  });
});

describe("insan kulagi hazir araligi", () => {
  it("20 Hz - 20 kHz değerindedir ve eşitliği denetler", () => {
    expect(INSAN_KULAGI_ARALIGI).toEqual([20, 20000]);
    expect(aralikAyni([20, 20000], INSAN_KULAGI_ARALIGI)).toBe(true);
    expect(aralikAyni([20, 20001], INSAN_KULAGI_ARALIGI)).toBe(false);
    expect(aralikAyni(null, INSAN_KULAGI_ARALIGI)).toBe(false);
    expect(HAZIR_ARALIKLAR.map((h) => h.anahtar)).toEqual(["insan", "infra", "ultra"]);
    expect(hazirAralikAnahtari(INSAN_KULAGI_ARALIGI)).toBe("insan");
    expect(hazirAralikAnahtari([7, 20])).toBe("infra");
    expect(hazirAralikAnahtari([100, 200])).toBeNull();
    expect(hazirAralik("ultra")).toEqual([20000, 1300000]);
    expect(hazirAralik("yok")).toBeNull();
  });
});

describe("bantSayisi", () => {
  it("hz değerinin bandındaki canlıları sayar", () => {
    const liste = [7, 19, 20, 1000, 20000, 20001, 1300000].map((peak) => ({ peak }));
    expect(bantSayisi(liste, 10)).toBe(2);
    expect(bantSayisi(liste, 1000)).toBe(3);
    expect(bantSayisi(liste, 100000)).toBe(2);
    expect(bantSayisi([{ peak: 0 }, { peak: Number.NaN }, { peak: 100 }], 100)).toBe(1);
    expect(bantSayisi(liste, 0)).toBe(0);
  });
});

describe("aralikSayisi", () => {
  it("aralık içindeki canlıları sayar", () => {
    const liste = [7, 19, 20, 1000, 20000, 20001, 1300000].map((peak) => ({ peak }));
    expect(aralikSayisi(liste, [20, 20000])).toBe(3);
    expect(aralikSayisi(liste, [20000, 20])).toBe(3);
    expect(aralikSayisi(liste, [7, 20])).toBe(3);
    expect(aralikSayisi(liste, null)).toBe(0);
    expect(aralikSayisi([{ peak: 0 }, { peak: 100 }], [0, 200])).toBe(0);
  });
});

describe("bantAralikAdi", () => {
  it("aynı bantta tek ad, farklı bantta alt – üst", () => {
    expect(bantAralikAdi("Duyulabilir (3 canlı)", "Duyulabilir (3 canlı)")).toBe("Duyulabilir (3 canlı)");
    expect(bantAralikAdi("İnfrases (1 canlı)", "Ultrases (2 canlı)")).toBe("İnfrases (1 canlı) – Ultrases (2 canlı)");
  });
});

describe("aralikBasligi", () => {
  it("hazır ad bant adıyla birleşir, aynıysa tekrarlamaz, yoksa Frekans", () => {
    expect(aralikBasligi("İnsan kulağı", "Duyulabilir (3 canlı)")).toBe("İnsan kulağı (Duyulabilir (3 canlı))");
    expect(aralikBasligi("İnfrases", "İnfrases")).toBe("İnfrases");
    expect(aralikBasligi(null, "Duyulabilir (3 canlı)")).toBe("Frekans");
    expect(aralikBasligi("Ultrases", "")).toBe("Ultrases");
  });
});

describe("aralikSecildiMetni", () => {
  it("başlık, aralık, bant son eki, sayı ve oranı kurar", () => {
    expect(aralikSecildiMetni("İnsan kulağı (Duyulabilir)", [20, 20000], "", 12, 30)).toBe("İnsan kulağı (Duyulabilir) aralığı seçildi: 20 Hz – 20 kHz, 12 canlı, %30.");
    expect(aralikSecildiMetni("Frekans", [100, 20000], " (Duyulabilir)", 3, 8)).toBe("Frekans aralığı seçildi: 100 Hz – 20 kHz (Duyulabilir), 3 canlı, %8.");
    expect(aralikSecildiMetni("Frekans", [20000, 20], "", 1, 1)).toBe("Frekans aralığı seçildi: 20 Hz – 20 kHz, 1 canlı, %1.");
  });
});

describe("aralikTemizlendiMetni", () => {
  it("önceki aralık varsa başlık ve izi yazar, yoksa genel bildirim", () => {
    expect(aralikTemizlendiMetni("İnfrases", [7, 20], "")).toBe("İnfrases aralığı temizlendi (7 Hz – 20 Hz).");
    expect(aralikTemizlendiMetni("Frekans", [100, 20000], ", Duyulabilir")).toBe("Frekans aralığı temizlendi (100 Hz – 20 kHz, Duyulabilir).");
    expect(aralikTemizlendiMetni(null, null, "")).toBe("Frekans aralığı temizlendi.");
    expect(aralikTemizlendiMetni("Frekans", null, "")).toBe("Frekans aralığı temizlendi.");
  });
});

describe("ozetRozetMetni", () => {
  it("sayı, oran ve Hz aralığını kurar", () => {
    expect(ozetRozetMetni([20, 20000], 12, 30)).toBe("12 canlı · %30 · 20 Hz – 20 kHz");
  });
});

describe("cipMetni", () => {
  it("hazırda adıyla, değilse Hz aralığıyla yazar", () => {
    expect(cipMetni("İnsan kulağı", [20, 20000], 12, 30)).toBe("İnsan kulağı · %30 · 12 canlı ×");
    expect(cipMetni(null, [100, 20000], 3, 8)).toBe("100 Hz – 20 kHz · %8 · 3 canlı ×");
  });
});

describe("cipEtiketi", () => {
  it("temizleme etiketini başlıkla kurar", () => {
    expect(cipEtiketi("Ultrases", [20000, 1300000], 5, 40)).toBe("Ultrases aralığını temizle (20 kHz – 1,3 MHz, 5 canlı, %40)");
    expect(cipEtiketi(null, [100, 20000], 3, 8)).toBe("Frekans aralığını temizle (100 Hz – 20 kHz, 3 canlı, %8)");
  });
});

describe("cipBasligi", () => {
  it("ipucunu aralık, sayı ve oranla kurar", () => {
    expect(cipBasligi([100, 20000], 3, 8)).toBe("100 Hz – 20 kHz · 3 canlı · %8");
  });
});

describe("hazirDugmeMetinleri", () => {
  it("etiket ve başlığı kurar", () => {
    expect(hazirDugmeEtiketi("İnfrases", [7, 20])).toBe("İnfrases aralığını seç (7 Hz – 20 Hz)");
    expect(hazirDugmeBasligi("İnfrases", [7, 20])).toBe("İnfrases: 7 Hz – 20 Hz");
  });
});

describe("aralikOrani", () => {
  it("yüzdeyi yuvarlar, toplam yoksa 0 verir", () => {
    expect(aralikOrani(3, 10)).toBe(30);
    expect(aralikOrani(1, 3)).toBe(33);
    expect(aralikOrani(0, 0)).toBe(0);
    expect(aralikOrani(5, 0)).toBe(0);
  });
});

describe("ayarDugmeEtiketi", () => {
  it("tüm hedef/yön birleşimlerinde etiketi kurar", () => {
    expect(ayarDugmeEtiketi("aralik", "daralt")).toBe("Frekans aralığını daralt");
    expect(ayarDugmeEtiketi("aralik", "genislet")).toBe("Frekans aralığını genişlet");
    expect(ayarDugmeEtiketi("sol", "genislet")).toBe("Frekans aralığının sol kenarını genişlet");
    expect(ayarDugmeEtiketi("sol", "daralt")).toBe("Frekans aralığının sol kenarını daralt");
    expect(ayarDugmeEtiketi("sag", "daralt")).toBe("Frekans aralığının sağ kenarını daralt");
    expect(ayarDugmeEtiketi("sag", "genislet")).toBe("Frekans aralığının sağ kenarını genişlet");
  });
});

describe("Hz ipucu metinleri", () => {
  it("sürükleme ipucu metni sabittir", () => {
    expect(HARITA_SURUKLE_IPUCU_METNI).toBe("Sürükleyerek frekans aralığı seçin");
  });

  it("Hz ipucu alt/üst bandı ve sayıyı kurar", () => {
    expect(hzIpucuMetni("İnfrases (1 canlı)", "Ultrases (2 canlı)", 3)).toBe("Alt bandı: İnfrases (1 canlı) · Üst bandı: Ultrases (2 canlı) · Aralıkta 3 canlı");
  });

  it("bant ipucu adı ve sayıyı kurar, sınır etiketi kenara göre değişir", () => {
    expect(bantIpucuMetni("Duyulabilir", 7)).toBe("Duyulabilir bandında 7 canlı");
    expect(sinirGirdiEtiketi("lo")).toBe("Aralık alt sınırı (Hz)");
    expect(sinirGirdiEtiketi("hi")).toBe("Aralık üst sınırı (Hz)");
    expect(sinirMetni("lo")).toBe("Alt Hz");
    expect(sinirMetni("hi")).toBe("Üst Hz");
  });
});

describe("sabit düğme metinleri", () => {
  it("kopyala ve haritada göster metinleri tek kaynaktan gelir", () => {
    expect(BAGLANTI_KOPYALA_METNI).toBe("Bağlantıyı kopyala");
    expect(HARITADA_GOSTER_METNI).toBe("Haritada göster");
    expect(HARITADA_GOSTER_ETIKETI).toBe("Seçili aralığı haritada göster");
    expect(canliHaritaEtiketi("Grus grus")).toBe("Grus grus canlısını haritada göster");
  });

  it("kapat düğmesi etiket ve başlıkları sabittir", () => {
    expect(OZET_KAPAT_ETIKETI).toBe("Özeti kapat (Esc)");
    expect(OZET_KAPAT_BASLIGI).toBe("Kapat (Esc)");
    expect(SURUKLEME_IPUCU_KAPAT_ETIKETI).toBe("Sürükleme ipucunu kapat");
    expect(SURUKLEME_IPUCU_KAPAT_BASLIGI).toBe("İpucunu kapat");
  });

  it("ayarlama düğmelerinin görünen metinleri etiketiyle eşleşir", () => {
    expect(ayarDugmeMetni("aralik", "daralt")).toBe("Daralt");
    expect(ayarDugmeMetni("aralik", "genislet")).toBe("Genişlet");
    expect(ayarDugmeMetni("sol", "genislet")).toBe("Solu genişlet");
    expect(ayarDugmeMetni("sol", "daralt")).toBe("Solu daralt");
    expect(ayarDugmeMetni("sag", "daralt")).toBe("Sağı daralt");
    expect(ayarDugmeMetni("sag", "genislet")).toBe("Sağı genişlet");
  });
});

describe("harita ve seçim sabitleri", () => {
  it("harita düğmesi ve grup etiketi sabittir", () => {
    expect(HARITA_DUGME_METNI).toBe("Frekans haritası");
    expect(HARITA_GRUP_ETIKETI).toBe("Frekans haritası: noktalar canlılara karşılık gelir; tıklayınca dosyası açılır, sürükleyince frekans aralığı seçilir");
  });

  it("bant ızgara etiketi, başlığı ve seçim metni kurulur", () => {
    expect(bantIzgarasiEtiketi("Duyulabilir", 12)).toBe("Duyulabilir bandına göre süz (12 canlı)");
    expect(bantIzgarasiBasligi("Duyulabilir", "İnsan Kulağı", 12)).toBe("Duyulabilir — insan kulağı (12 canlı)");
    expect(bantSecimMetni("İnfrases", 3)).toBe("İnfrases (3 canlı)");
  });

  it("seçim kutusu ve bant seçim metinleri sabittir", () => {
    expect(BANT_SECIM_ETIKETI).toBe("Frekans bandı");
    expect(BANT_SECIM_TUM_METNI).toBe("Tüm bantlar");
    expect(YALNIZCA_FAVORILER_METNI).toBe("Yalnızca favoriler");
    expect(HAZIRDA_BANDI_SEC_METNI).toBe("Hazırda bandı da seç");
  });
});

describe("arama/grup/sıralama sabitleri", () => {
  it("etiketler ve tüm seçeneği sabittir", () => {
    expect(ARA_ETIKETI).toBe("Canlı ara");
    expect(ARA_IPUCU_METNI).toBe("Canlı ara (Ctrl+K)");
    expect(GRUP_ETIKETI).toBe("Grup");
    expect(GRUP_TUM_METNI).toBe("Tüm gruplar");
    expect(SIRALAMA_ETIKETI).toBe("Sıralama");
  });

  it("sıralama seçenekleri değer ve metniyle tek listedir", () => {
    expect(SIRALAMA_SECENEKLERI).toEqual([
      { deger: "frekans", metin: "Frekansa göre" },
      { deger: "isim", metin: "İsme göre" },
      { deger: "dinleme", metin: "En çok dinlediğim" },
    ]);
  });
});

describe("nokta düğme metinleri", () => {
  it("etiketi ve başlığı ad, özet ve aralık dışı durumuna göre kurar", () => {
    expect(noktaEtiketi("Grus grus", "921,6 Hz", false)).toBe("Grus grus (921,6 Hz) seç");
    expect(noktaEtiketi("Grus grus", "921,6 Hz", true)).toBe("Grus grus (921,6 Hz) — seçili aralığın dışında seç");
    expect(noktaBasligi("Grus grus", "921,6 Hz", false, false)).toBe("Grus grus — 921,6 Hz");
    expect(noktaBasligi("Grus grus", "921,6 Hz", true, true)).toBe("Bugünün canlısı: Grus grus — 921,6 Hz · seçili aralığın dışında");
    expect(noktaSecimDuyurusu("Grus grus", "921,6 Hz", false)).toBe("Grus grus (921,6 Hz) seç.");
    expect(noktaSecimDuyurusu("Grus grus", "921,6 Hz", true)).toBe("Grus grus (921,6 Hz) — seçili aralığın dışında seç.");
    expect(noktaSinifi(false, false)).toBe("size-2.5 ring-white/70");
    expect(noktaSinifi(false, true)).toBe("size-3.5 ring-needle");
    expect(noktaSinifi(true, false)).toBe("size-3.5 animate-pulse ring-needle");
    expect(noktaSinifi(true, true)).toBe("size-3.5 animate-pulse ring-needle");
  });

  it("bölge adları şerit başlıklarıyla aynı kaynaktan gelir", () => {
    expect([ZONES.infra.label, ZONES.ses.label, ZONES.ultra.label]).toEqual(["İnfrases", "Duyulabilir", "Ultrases"]);
  });
});

describe("sesEtiketi", () => {
  it("çalma durumuna göre etiketi kurar", () => {
    expect(sesEtiketi("Grus grus", false)).toBe("Grus grus sesini çal");
    expect(sesEtiketi("Grus grus", true)).toBe("Grus grus sesini durdur");
  });
});

describe("hazirDugmeStili", () => {
  it("seçili ve değilken bant rengiyle görünümü kurar", () => {
    expect(hazirDugmeStili(true, "#a34e00", "#faeadb")).toEqual({ background: "#a34e00", color: "#fff", borderColor: "#a34e00" });
    expect(hazirDugmeStili(false, "#a34e00", "#faeadb")).toEqual({ background: "#faeadb", color: "#a34e00", borderColor: "#a34e00" });
  });
});

describe("CETVEL_ISARETLERI", () => {
  it("işaretler değer ve metniyle tek listedir, sıralıdır", () => {
    expect(CETVEL_ISARETLERI).toEqual([
      { hz: 7, metin: "7 Hz" },
      { hz: 100, metin: "100 Hz" },
      { hz: 1000, metin: "1 kHz" },
      { hz: 20000, metin: "20 kHz" },
      { hz: 100000, metin: "100 kHz" },
      { hz: 1000000, metin: "1 MHz" },
    ]);
    expect(CETVEL_ISARETLERI.every((t1, i, a) => i === 0 || a[i - 1].hz < t1.hz)).toBe(true);
  });

  it("işaret konumları cetvel boyunca sıralı ve sınırlar içindedir, metinler benzersizdir", () => {
    const konumlar = CETVEL_ISARETLERI.map((t1) => toPos(t1.hz));
    expect(konumlar[0]).toBe(0);
    expect(konumlar.every((k, i, a) => i === 0 || a[i - 1] < k)).toBe(true);
    expect(konumlar[konumlar.length - 1]).toBeLessThan(1);
    expect(new Set(CETVEL_ISARETLERI.map((t1) => t1.metin)).size).toBe(CETVEL_ISARETLERI.length);
  });

  it("duyuru gecikmesi sabittir", () => {
    expect(ARALIK_DUYURU_GECIKMESI_MS).toBe(350);
    expect(OZET_ROZET_SURESI_MS).toBe(2200);
  });
});

describe("satır ve boş liste metinleri", () => {
  it("satır açma etiketi ve dinleme sayacı kurulur", () => {
    expect(satirAcEtiketi("Grus grus")).toBe("Grus grus dosyasını aç");
    expect(dinlemeSayacMetni(3)).toBe("×3 dinleme");
  });

  it("boş liste iletisi duruma göre seçilir, düğme metinleri sabittir", () => {
    expect(bosListeMetni(true)).toBe(BOS_FAVORI_METNI);
    expect(bosListeMetni(true)).toBe("Henüz favoriniz yok. Bir canlının sayfasındaki yıldıza basarak ekleyin.");
    expect(bosListeMetni(false)).toBe(BOS_LISTE_METNI);
    expect(bosListeMetni(false)).toBe("Bu ölçütlere uyan canlı yok.");
    expect(SUZGEC_TEMIZLE_METNI).toBe("Süzgeçleri temizle");
    expect(CANLI_EKLE_METNI).toBe("Bu canlıyı siz ekleyin");
  });
});

describe("basılı tutma tekrarı", () => {
  it("çarpan adımla büyür ve 4 katında sınırlanır", () => {
    expect(ayarTekrarCarpani(0)).toBe(1);
    expect(ayarTekrarCarpani(2)).toBe(2);
    expect(ayarTekrarCarpani(6)).toBe(4);
    expect(ayarTekrarCarpani(10)).toBe(4);
  });

  it("gecikme adımla kısalır ve 45 ms tabanına iner", () => {
    expect(ayarTekrarGecikmesi(0)).toBe(150);
    expect(ayarTekrarGecikmesi(1)).toBeCloseTo(127.5, 5);
    expect(ayarTekrarGecikmesi(20)).toBe(45);
    expect(ayarTekrarGecikmesi(100)).toBe(45);
  });
});
