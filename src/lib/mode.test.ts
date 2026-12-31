import { describe, expect, it } from "vitest";
import { safeNext, yolda,
  bugunTarih,
  CIKIS_YAP_METNI, DOKUM_ACIK_KEY, EKRAN_KORUYUCU_METNI, GIRIS_YAP_KAYIT_METNI, GIRIS_YAP_METNI, MEVCUT_SIFRE_METNI, PENCERELERI_SIFIRLA_METNI, SIFRE_DEGISTIR_ETIKETI, SIFRE_DEGISTIR_METNI, SIFRE_DEGISTIRILIYOR_METNI, SIFRE_KAYDEDILIYOR_METNI, SURUKLEME_IPUCU_SIFIRLA_METNI, SURUKLEME_IPUCU_SIFIRLA_SAY_METNI, YENIDEN_BASLAT_METNI, YENI_SIFRE_METNI, YENI_SIFRE_TEKRAR_METNI, HARITA_IPUCU_SIFIRLA_EVENT, HARITA_SURUKLE_IPUCU_KEY, OTURUM_IPTAL_METNI, SIFRE_BILGI_METNI, SIFRE_DEGISTI_OTURUM_METNI, SIFRE_DEGISTI_YEREL_METNI, SIFRE_UYUSMUYOR_METNI,
} from "./mode";

describe("safeNext", () => {
  it("site içi yolları korur", () => {
    expect(safeNext("/?canli=mavi-balina")).toBe("/?canli=mavi-balina");
    expect(safeNext("/giris")).toBe("/giris");
  });

  it("açık yönlendirmeleri reddeder", () => {
    expect(safeNext("//evil.example/steal")).toBe("/");
    expect(safeNext("https://evil.example")).toBe("/");
    expect(safeNext("/\\evil.example")).toBe("/");
    expect(safeNext(undefined)).toBe("/");
    expect(safeNext(42)).toBe("/");
  });
});

describe("yolda", () => {
  it("önek yokken yolları aynen bırakır", () => {
    // Test ortamında NEXT_PUBLIC_TINIOS_BASE tanımlı değildir.
    expect(yolda("/giris")).toBe("/giris");
    expect(yolda("https://example.com/x")).toBe("https://example.com/x");
  });
});

describe("bugunTarih", () => {
  it("yerel günün tarihini YYYY-MM-DD biçiminde verir", () => {
    expect(bugunTarih(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
    expect(bugunTarih(new Date(2026, 11, 31, 0, 1))).toBe("2026-12-31");
  });
});

describe("harita sürükleme ipucu anahtarı", () => {
  it("sabit anahtar ve sıfırlama olayını verir", () => {
    expect(HARITA_SURUKLE_IPUCU_KEY).toBe("tinios-harita-surukle-ipucu");
    expect(HARITA_IPUCU_SIFIRLA_EVENT).toBe("tinios-harita-ipucu-sifirla");
    expect(DOKUM_ACIK_KEY).toBe("tinios-dokum-acik");
  });
});

describe("şifre/oturum sabit metinleri", () => {
  it("iletiler ve düğme metinleri sabittir", () => {
    expect(SIFRE_UYUSMUYOR_METNI).toBe("Yeni şifreler birbiriyle uyuşmuyor.");
    expect(SIFRE_DEGISTI_YEREL_METNI).toBe("Şifreniz değiştirildi. Yeni şifreniz yalnızca bu tarayıcıda özetli saklanır.");
    expect(SIFRE_DEGISTI_OTURUM_METNI).toBe("Şifreniz değiştirildi. Başka cihazlardaki oturumlar kapatıldı.");
    expect(SIFRE_BILGI_METNI).toBe("Şifre yalnızca bu tarayıcıda özetli saklanır. Çıkış yapsanız da kaydınız (adınız ve verileriniz) burada kalır: aynı e-posta ve şifreyle yeniden girersiniz.");
    expect(OTURUM_IPTAL_METNI).toBe("İptal et");
    expect(CIKIS_YAP_METNI).toBe("Çıkış yap");
  });
});

describe("giriş, şifre formu ve masaüstü sabit metinleri", () => {
  it("giriş metinleri sabittir", () => {
    expect(GIRIS_YAP_METNI).toBe("Giriş yap");
    expect(GIRIS_YAP_KAYIT_METNI).toBe("Giriş yap / Kayıt ol");
  });

  it("şifre formu etiket ve düğme metinleri sabittir", () => {
    expect(SIFRE_DEGISTIR_ETIKETI).toBe("Şifre değiştir");
    expect(MEVCUT_SIFRE_METNI).toBe("Mevcut şifre");
    expect(YENI_SIFRE_METNI).toBe("Yeni şifre");
    expect(YENI_SIFRE_TEKRAR_METNI).toBe("Yeni şifre (tekrar)");
    expect(SIFRE_DEGISTIR_METNI).toBe("Şifreyi değiştir");
    expect(SIFRE_DEGISTIRILIYOR_METNI).toBe("Değiştiriliyor…");
    expect(SIFRE_KAYDEDILIYOR_METNI).toBe("Kaydediliyor…");
  });

  it("masaüstü düğme metinleri sabittir", () => {
    expect(PENCERELERI_SIFIRLA_METNI).toBe("Pencereleri sıfırla");
    expect(EKRAN_KORUYUCU_METNI).toBe("Ekran koruyucu");
    expect(YENIDEN_BASLAT_METNI).toBe("Yeniden başlat");
    expect(SURUKLEME_IPUCU_SIFIRLA_METNI).toBe("Sürükleme ipucunu sıfırla");
    expect(SURUKLEME_IPUCU_SIFIRLA_SAY_METNI).toBe("Sürükleme ipucu yeniden gösterilecek.");
  });
});
