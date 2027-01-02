import { describe, expect, it } from "vitest";
import { safeNext, yolda,
  bugunTarih,
  CIKIS_YAP_METNI, DOKUM_ACIK_KEY, EKRAN_KORUYUCU_METNI, GIRIS_YAP_KAYIT_METNI, GIRIS_YAP_METNI, MEVCUT_SIFRE_METNI, PENCERELERI_SIFIRLA_METNI, SIFRE_DEGISTIR_ETIKETI, SIFRE_DEGISTIR_METNI, SIFRE_DEGISTIRILIYOR_METNI, SIFRE_KAYDEDILIYOR_METNI, SURUKLEME_IPUCU_SIFIRLA_METNI, SURUKLEME_IPUCU_SIFIRLA_SAY_METNI, YENIDEN_BASLAT_METNI, YENI_SIFRE_METNI, YENI_SIFRE_TEKRAR_METNI, HARITA_IPUCU_SIFIRLA_EVENT, HARITA_SURUKLE_IPUCU_KEY, OTURUM_IPTAL_METNI, SIFRE_BILGI_METNI, SIFRE_DEGISTI_OTURUM_METNI, SIFRE_DEGISTI_YEREL_METNI, SIFRE_UYUSMUYOR_METNI,
AYAR_BASLIK_ARSIV, AYAR_BASLIK_DUVAR, AYAR_BASLIK_HATIRLATMA, AYAR_BASLIK_HESAP, AYAR_BASLIK_SES_GORUNUM, AYAR_BASLIK_TEMA, AYAR_BASLIK_VERI_KAYNAKLARI, AYAR_BASLIK_VERI_YEDEGI, ACIK_OTURUMLAR_METNI, GIRIS_BASLIK_METNI, GIRIS_BEKLE_METNI, GIRIS_GRUP_ETIKETI, GIRIS_ISTEK_ALINAMADI_METNI, GIRIS_YAPILAMADI_METNI, GIRISE_DON_METNI, GIZLE_METNI, GOSTER_METNI, HESABIMI_OLUSTUR_METNI,
ARASTIRMA_PANELI_BASLIGI, GORUNUM_ETIKETI, VERI_HARITASI_SECENEGI, DIGER_CANLILARA_SECENEGI, TUM_ETKI_YOLLARI_SECENEGI, DOGRUDAN_DINLEYEREK_SECENEGI, DOLAYLI_SECENEGI, UYARI_SECENEGI, BILIMSEL_SECENEGI, YOK_SECENEGI, TUM_ETKILER_SECENEGI, YARAR_GORENLER_SECENEGI, ZARAR_GORENLER_SECENEGI, TEPKI_VERENLER_SECENEGI, KANIT_NOTU, KANIT_DUZEYLERI_METNI, ETKI_BULUNAMADI_METNI, VERI_HARITASI_ACIKLAMASI, KURESEL_SAYILAR_YUKLENIYOR_METNI, ALEM_ETIKETI, TUR_ADI_ETIKETI, SESLI_TUR_ETIKETI, HER_1000_TURDEN_DINLENEN_ETIKETI, ARSIVDE_ETIKETI, ACILABILEN_TUR_ADI_ETIKETI, GBIF_OMURGA_ETIKETI, SES_KAYDI_OLAN_TUR_ETIKETI, INATURALIST_ETIKETI, ATLASTA_OLCULEN_TUR_ETIKETI, KAYITLARDAN_OTOMATIK_OLCUM_ETIKETI, KAYNAKLARIYLA_ISLENEN_ETIKETI, TINIos_ARSIVI_ETIKETI,
CANLI_BULUNAMADI_METNI, ARSIVI_AC_METNI, OS_ADI, CANLI_ARA_MENU_METNI, DUVAR_KAGIDINI_DEGISTIR_METNI, TUMUNU_KUCULT_METNI, PENCERELERI_DIZ_METNI, UCBIRIMI_AC_METNI, AYARLAR_MENU_METNI, sonDinledigimiCalEtiketi,
ISTASYON_BASLIGI, SPEKTRUMU_INDIR_METNI, DUVAR_KAGIDI_YAP_METNI, SES_DOSYASI_SECIN_METNI, DOSYADA_SES_YOK_METNI, CANLI_OLARAK_EKLE_METNI, OLCUM_AKTARILDI_METNI, AYNI_FREKANS_BASLIGI, AYNI_FREKANS_NOTU, KAYDEDILMIS_OLCUM_BASLIGI, OLCUM_SECIN_SECENEGI, KIRMIZI_BU_OLCUM_ETIKETI, KESIKLI_GRI_ETIKETI,
AVCI_BASLIGI, AVCI_ACIKLAMASI, AVCI_SORU_YOK_NOTU, DOGRU_ETIKETI, YANLIS_ETIKETI, SERI_ETIKETI, EN_IYI_SERI_ETIKETI, PUANI_SIFIRLA_METNI, A_SESINI_CAL_METNI, B_SESINI_CAL_METNI, DUELLO_A_SESI, DUELLO_B_SESI, DURDUR_METNI, DUELLO_SORUSU_METNI, DOGRU_UNLEMI_METNI, DEGIL_METNI, SONRAKI_SORU_METNI,
PORTRE_ACIKLAMASI, FOTOGRAF_IKI_NOKTA_ETIKETI, FREKANS_PORTRESI_SECENEGI, SES_TURU_ETIKETI, SESI_INDIR_METNI, KAYITTA_OLCTUGUMUZ_BASKIN_ETIKETI, KAYIT_ETIKETI, ARALIGI_ETIKETI, INSAN_KULAGI_ARALIGI_NOTU, DUZEYLER_NE_DEMEK_METNI, HANGI_CANLILARI_ETKILIYOR_BASLIGI, SES_ETKISI_GOSTERILMEDI_METNI, NASIL_OLUSUYOR_BASLIGI, SINIFLANDIRMA_KAYITLAR_METNI, SIL_METNI, VAZGEC_METNI, EKLEDIGIM_CANLIYI_SIL_METNI,
YASAM_AGACI_BASLIGI, ADI_KONMUS_ILK, TUR_ACILABILIR_NOTU, TANESININ_SES_KAYDI_NOTU, AGAC_ACIKLAMASI, BUTUN_CANLILARDA_ARA_ETIKETI, TUM_YASAM_METNI, BELGESELLERI_IZLE_METNI, FREKANS_DOSYASINI_AC_METNI, ALT_DALLAR_BASLIGI, BU_DALDA_DINLENEBILENLER_BASLIGI, FREKANS_YAZANLAR_NOTU, enCokGozlenenMetni, kayitEtiketi,
KESIF_YOLUN_BASLIGI, SIRADAKI_ETIKETI, YOL_TAMAMLANDI_METNI, TAMAMLANANLAR_ETIKETI, DINLEME_PROFILIN_BASLIGI, HENUZ_DINLEME_YOK_METNI, BASKIN_BOLGENIZ_ETIKETI, SON_7_GUN_BASLIGI, HENUZ_HAREKET_YOK_METNI, EN_COK_DINLEDIGINIZ_ETIKETI, DINLEME_KATEGORI_ETIKETI, BELGESEL_KATEGORI_ETIKETI, OLCUM_KATEGORI_ETIKETI, YENI_CANLI_KATEGORI_ETIKETI, KARSILASTIRMA_KATEGORI_ETIKETI, SON_DINLEDIKLERIN_BASLIGI, BUGUNUN_CANLISI_BASLIGI, ACILABILEN_CANLI_TUR_ADI_ETIKETI, ALINAMADI_METNI, AGACTAN_KARINCAYA_METNI, dinlemeSayisiMetni, gorevSayisiEtiketi, hareketSayisiMetni, kezSayisiMetni, sesiniCalEtiketi, tanesininSesKaydiVarMetni,
ATLAS_BASLIGI, ATLAS_ACIKLAMASI_ILK, ATLAS_STATIK_NOTU, ATLAS_SUNUCU_NOTU, DURAKLAT_METNI, ISLEMEYI_BASLAT_METNI, TUR_OLCULDU_METNI, TUR_INCELENDI_METNI, ATLAS_YUKLENIYOR_METNI, ATLAS_BOS_NOTU, ATLAS_DIPNOT_ILK, TARAYICININ_METNI, SUNUCUNUN_METNI, ACAMADIGI_KAYITLAR_NOTU, SES_COZUMLENIYOR_METNI, SES_COZULEMEDI_METNI, FREKANS_KODU_ILK, DUYULAN_METNI, GERCEK_METNI, FREKANS_KODU_SON, ISLETIM_SLOGANI, ATLAMAK_ICIN_TIKLAYIN_METNI, CALISIYOR_METNI, dahaFazlaGosterMetni,
KORUMA_DURUMU_ETIKETI, FOTO_LISANS_NOTU, FREKANS_PORTRESI_NOTU, PORTRE_NOTR_NOTU, DUNYADAN_KAYITLAR_BASLIGI, BITKI_MANTAR_NOTU, OLCUMLERI_INDIR_CSV_METNI, TONU_CAL_METNI, DUVAR_YAP_METNI, AC_METNI, KLASOR_NOTU, NOTLARIM_BASLIGI, KAYNAKLAR_ARASTIRMALAR_BASLIGI, SES_YAYINI_YOK_NOTU, YAKIN_CANLILAR_BASLIGI, YAKIN_CANLILAR_NOTU, gozlemMetni,
HAYVAN_DILI_BASLIGI, HAYVAN_DILI_ACIKLAMA_ILK, HAYVAN_DILI_ACIKLAMA_ORTA, EGITSEL_CIKARIMLAR_METNI, HAYVAN_DILI_ACIKLAMA_SON, HAYVANLAR_KELIMELER_METNI, SU_AN_ETIKETI, SES_YOK_METNI, HAYVAN_DINLENIYOR_METNI, SURE_ETIKETI, SN_ETIKETI, DARBE_ETIKETI, PERDE_YONU_ETIKETI, SESLI_ORAN_ETIKETI, KALIP_UYGUNLUGU_ETIKETI, DOGRU_UNLEM_METNI, BASKIN_PERDE_PARENTEZ_ETIKETI, KAPALI_SECENEGI, RADYO_UYKU_NOTU, MIKROFON_HATA_METNI, DUVAR_KAYDEDILEMEDI_METNI, ISTASYON_NOT_ILK, DUYAMAZ_NOTU, SINIFINDAN_ETIKETI, FREKANSI_ISLENMIS_BASLIGI, DUNYADAKI_BUTUN_BASLIGI, EN_AZ_IKI_HARF_METNI, KURESEL_TARAMA_METNI, SON_KULLANILANLAR_BASLIGI, DUELLO_A_ETIKETI, DUELLO_B_ETIKETI, DAHA_PES_OLAN_ETIKETI, BU_SES_ETIKETI, ZIRVESI_ETIKETI, BOLGESINDE_ETIKETI, KALAN_ETIKETI, CEVRESINDE_YASAYANLAR_METNI, adiylaBulunamadiMetni, katalogdaYokMetni, tumuMetni, videoArsivindeBasligi, yanitMetni,
SES_KAYDI_YOK_NOTU, TURKCE_SES_MOTORU_YOK_NOTU, DINLE_METNI, HESABINIZ_NOTU, ISTASYON_ACIKLAMA_METNI, ISTASYON_DOSYA_NOTU, KARSILASTIRMA_NOTU, VIDEO_HAK_NOTU, KAYNAK_EKLENMEDI_METNI, TAHMIN_NOTU, HAYVAN_PET_NOTU_ILK, BES_SANIYE_DINLEYIN_METNI, PET_HAYVAN_NOTU_SON, FAVORILER_BASLIGI, ACILIYOR_METNI, OTURUM_KAPATILIYOR_METNI, SES_DURDU_METNI, PENCERELER_DIZILDI_METNI, TON_KULLANIM_METNI, NUMARADA_SONUC_YOK_METNI, SONUC_YOK_METNI, ALINAMADI_NOKTALI_METNI, ARAMA_YAPILAMADI_METNI, dakikaMetni,
HARITA_BAGLANTISI_KOPYALANDI_METNI, HATIRLATMA_ACILDI_METNI, TARAYICI_BILDIRIM_YOK_METNI, BILDIRIM_IZNI_VERILMEDI_METNI, DUVAR_KAGIDI_SPEKTRUM_OLDU_METNI, VIDEO_LISTEDEN_CIKARILDI_METNI, SES_ACILAMADI_METNI, SON_DINLEME_YOK_METNI, BUGUNUN_CANLISI_BULUNAMADI_METNI, SES_DURDURULDU_METNI, aciliyorDuyurusu, anlasilamadiDuyurusu, belgeselAciliyorDuyurusu, bugununCanlisiDuyurusu, rastgeleSecimDuyurusu, sinifaEklendiMetni, spektrumDuvarMetni, yenidenCaliniyorDuyurusu,
ARSIV_ISLENMIS_DEGER_ETIKETI, KAYIT_OLCUM_NOTU, KAYNAK_ETIKETI, MIKROFON_SECENEGI, SES_DOSYASI_SECENEGI, DAL_YUKLENIYOR_METNI, BOLUM_ETIKETI, SESINIZ_KAYDEDILIYOR_METNI, COZUMLENIYOR_METNI, tekKayitOlcuMetni,
GUNLUK_HEDEF_ACIKLAMASI, GUNLUK_HEDEF_ETIKETI, GUNLUK_HEDEF_ILERLEMESI_ETIKETI, gunlukHedefDurumu, gunlukHedefOrani, gunlukHedefSecenegi,
PAYLASIM_KARTI_INDIR_METNI, KART_URETILIYOR_METNI, KART_ZIRVE_ETIKETI, SITE_KOKU_METNI, BELGESELLER_BASLIGI, DINLET_ETIKETI, PERDESINDE_SESINIZ_METNI, hazirDinleMetni, hataMetni, kaydiniCalEtiketi, canliSilOnayMetni, kacKezDinledinizMetni, CUBUK_NOTU_ILK, TARIH_ALINDI_NOTU, HENUZ_ADI_KONMAMIS_ILK, MIKROP_NOT_ORAT, TAHMIN_NOT_SON, BOSLUGU_KAPAT_METNI, YASAM_AGACINI_GEZ_METNI, KENDINIZ_DINLEYIN_METNI,
YONTEM_BASLIK_SES_GERCEK, YONTEM_BASLIK_UC_KAYNAK, YONTEM_BASLIK_TEK_KOD, YONTEM_BASLIK_BELGESEL, YONTEM_BASLIK_GUVENLI, GERCEK_KAYIT_ETIKETI, SES_MODELI_ETIKETI, SAF_TON_ETIKETI, ARSIVDE_ISLENMIS_ETIKETI, KAYITTAN_OTOMATIK_OLCUM_ETIKETI, ATLAS_OLCUMU_ETIKETI, AKRABA_BILGISI_ETIKETI, GERCEK_KAYIT_ACIKLAMASI, SES_MODELI_ACIKLAMASI, SAF_TON_ACIKLAMASI, ARSIVDE_ISLENMIS_ACIKLAMASI, KAYITTAN_OTOMATIK_OLCUM_ACIKLAMASI, ATLAS_OLCUMU_ACIKLAMASI, AKRABA_BILGISI_ACIKLAMASI, YONTEM_FREKANS_YOK_NOTU, KANIT_DUZEYLERI_NOTU, TEK_KOD_ACIKLAMASI, BELGESEL_YONTEM_ACIKLAMASI, GUVENLI_DINLEME_METNI, KANIT_DUZEYI_3_ACIKLAMASI, KANIT_DUZEYI_2_ACIKLAMASI, KANIT_DUZEYI_1_ACIKLAMASI, KANIT_DUZEYI_0_ACIKLAMASI, HESAP_AYARLARI_METNI, KAYIT_OL_METNI, KAYIT_IPUCU_METNI, MISAFIR_GIRIS_ACILAMADI_METNI, OTURUMLAR_YUKLENIYOR_METNI, SIFRE_METNI, SIFRE_IPUCU_METNI, SIFRE_SIFIRLANAMADI_METNI, SIFRE_SIFIRLANDI_METNI, SIFRE_SIFIRLAMA_BASLIK_METNI, SIFRE_TEKRAR_IPUCU_METNI, SIFREMI_SIFIRLA_METNI, SIFRENIZ_IPUCU_METNI, SIFIRLAMA_EPOSTA_METNI, SIFIRLAMA_GONDER_METNI, SUNUCU_ULASILAMADI_METNI, YENI_SIFRE_BASLIK_METNI,
HAZIR_BANT_TOGGLE_ACIKLAMASI, SES_DUZEYI_METNI, TOGGLE_ACILIS_ACIKLAMASI, TOGGLE_ACILIS_ETIKETI, TOGGLE_HAREKET_ACIKLAMASI, TOGGLE_HAREKET_ETIKETI, TOGGLE_KISA_SESLI_ONAY_ACIKLAMASI, TOGGLE_KISA_SESLI_ONAY_ETIKETI, TOGGLE_SESLI_ONAY_ACIKLAMASI, TOGGLE_SESLI_ONAY_ETIKETI,
ADINIZ_IPUCU_METNI, ADINIZ_METNI, EPOSTA_ETIKETI, EPOSTA_IPUCU_METNI, HARITA_IPUCU_YAYIN_GECIKMESI_MS, MISAFIR_ADI, MISAFIR_GEZ_METNI, SIFREMI_UNUTTUM_METNI, YA_DA_METNI,
GIRIS_ALT_METNI, STATIK_NOT_METNI,
BILDIRIM_DESTEKSIZ_METNI, BILDIRIM_IZIN_RED_METNI, DOKUM_HATIRLA_ACIKLAMASI, DOKUM_HATIRLA_ETIKETI, HATIRLATMA_ACIKLAMASI, HATIRLATMA_ACIK_METNI, HER_GUN_HATIRLAT_METNI, KENDI_SPEKTRUMUM_METNI, TEMA_ACIK_ETIKETI, TEMA_ACIKLAMASI, TEMA_KOYU_ETIKETI, VERI_KAYNAKLARI_METNI,
ANA_EKRAN_ETIKETI, BASLAT_ETIKETI, BASLAT_MENUSU_ETIKETI, GOREV_CUBUGU_ETIKETI, KAYIT_CALIYOR_METNI, RADYODA_AC_BASLIGI, SAAT_AYARLAR_ETIKETI, SESI_DURDUR_ETIKETI, SESLI_KOMUT_DINLENIYOR_ETIKETI, SESLI_KOMUT_ETIKETI,
HESAP_MENUSU_ETIKETI,
BU_DALDAN_FREKANSI_ISLENENLER_BASLIGI, FREKANS_ATLASI_OLCUMU_BASLIGI,
ARSIVE_CANLI_EKLE_BASLIGI, ISTASYON_OLCUMU_AKTARILDI_METNI, CANLI_EKLE_ACIKLAMASI, ADI_ETIKETI, ADI_YER_TUTUCU, LATINCE_ADI_ETIKETI, LATINCE_ADI_IPUCU, LATINCE_ADI_YER_TUTUCU, GRUP_ALAN_ETIKETI, YASAM_ALANI_ETIKETI, YASAM_ALANI_YER_TUTUCU, FREKANS_HZ_BASLIGI, EN_DUSUK_ETIKETI, BASKIN_ETIKETI, EN_YUKSEK_ETIKETI, SESIN_BICIMI_ETIKETI, FOTOGRAF_ETIKETI, FOTOGRAF_IPUCU, NASIL_URETILIYOR_ETIKETI, NE_ISE_YARIYOR_ETIKETI, KIME_FAYDASI_VAR_BASLIGI, INSANA_FAYDASI_ETIKETI, KANIT_DUZEYI_ETIKETI, FAYDALANAN_CANLI_ETIKETI, BU_CANLIYA_ETKISI_ETIKETI, KAYNAK_BASLIGI_ETIKETI, KAYNAK_BAGLANTISI_ETIKETI, KAYNAK_BAGLANTISI_YER_TUTUCU, EKLENIYOR_METNI, ARSIVE_EKLE_METNI,
NIYET_YER_TUTUCU, RADYO_HZ_YER_TUTUCU, VIDEO_BAGLANTISI_ETIKETI, VIDEO_BAGLANTISI_YER_TUTUCU, YASAM_AGACI_ARA_YER_TUTUCU,
TURKCE_SES_ALTYAZIYLA_IZLE_METNI, KAPAT_METNI, BUTUN_DILLER_SECENEGI, TURKCE_SES_ALTYAZI_SECENEGI, INGILIZCE_SECENEGI, BUTUN_KAYNAKLAR_SECENEGI, BAGLANTIYLA_EKLE_METNI, BUTUN_SINIFLAR_METNI, YENIDEN_DENE_METNI, BELGESELLER_YUKLENIYOR_METNI, VIDEO_ARSIVLERINDE_ARANIYOR_METNI, AKRABA_BELGESELLER_NOTU, YAKIN_AKRABALARI_BASLIGI, SUZGECLE_VIDEO_YOK_METNI, ARSIVLERDE_CANLI_ARA_METNI, ARANIYOR_METNI, YENI_BELGESEL_BULUNAMADI_METNI, YOUTUBE_ARAMA_KAPALI_METNI, YOUTUBE_DAHA_FAZLASI_METNI, YOUTUBE_DA_ARA_METNI, IZLENDI_ROZETI_METNI, SINIFI_ETIKETI, SECIN_SECENEGI, DILI_ETIKETI, TURKCE_SECENEGI, TURKCE_ALTYAZI_SECENEGI, BILMIYORUM_SECENEGI, DENETLENIYOR_METNI, EKLE_IZLE_METNI, VIDEO_EKLE_ACIKLAMASI, OYNATMA_LISTESI_ETIKETI, videoListedenCikarEtiketi,
BAGLANTI_KOPYALANAMADI_METNI, KOD_URETILIYOR_METNI, KOPYALANDI_METNI, QR_ACIKLAMASI, QR_ILE_PAYLAS_METNI, paylasimKoduEtiketi, qrKoduEtiketi,
HANGI_HAYVANA_SESLENIYORSUNUZ_METNI, NE_SOYLEMEK_ISTIYORSUNUZ_METNI, KAYDI_BITIR_METNI, KONUSMANIZI_KAYDEDIN_METNI, DINLENIYOR_PERDE_ETIKETI, KAYDIN_ORTANCA_PERDESI_ETIKETI, BANDINA_ORANI_METNI, NOTUNUZ_ETIKETI, NIYET_NOTU_DEVAMI, DINLEMEYI_BITIR_METNI, HAYVANI_DINLE_METNI, DOSYA_OLCMEK_ISTASYON_METNI, OLCUM_BASKIN_PERDE_ETIKETI, IPUCU_ETIKETI, PUANINIZ_ETIKETI, DOGRU_METNI, ILK_SORUYU_BASLAT_METNI, SESI_YENIDEN_DINLE_METNI, YENI_SORU_METNI, SIRA_SENDE_ETIKETI, TAKLIT_CUMLESI, TAKLIDIMI_OLC_METNI, SIZIN_ORTANCA_PERDENIZ_ETIKETI, HEDEF_ETIKETI, PERDE_NEREDEYSE_AYNI_METNI, PERDE_YAKIN_METNI, PERDE_UZAK_METNI, taklitPuanEtiketi,
YASAM_AGACINA_DON_METNI, ARSIVDE_ISLENDI_ETIKETI, ARSIV_DOSYASINI_AC_METNI, KAYIT_COZULEMEDI_METNI, KAYITTA_SES_YOK_METNI, ULTRASONIK_KAYIT_NOTU, BASKIN_FREKANS_ETIKETI, EN_GUCLU_FREKANS_ETIKETI, ARASINDA_DOLASIYOR_ETIKETI, SES_ARKA_PLAN_NOTU, OLCUMU_KAYDET_METNI, TEK_FREKANSI_YOK_METNI, OLCULUYOR_METNI, FREKANS_VERISI_YOK_METNI, GRUP_NOTU_METNI, GUVENILIR_OLCUM_YOK_METNI, ISTASYONU_AC_METNI, AKRABALARINDAN_BILINENLER_BASLIGI, AKRABA_BULGULAR_NOTU, INSAN_FAYDA_YOK_NOTU, ANSIKLOPEDI_OZETI_BASLIGI, VIKIPEDI_DE_OKU_METNI, KAYIT_INDIRILIYOR_METNI, TUR_METNI, SESLI_KOMUT_IPUCU_METNI, YUKLENIYOR_METNI, canliSayisiMetni,
BELGESEL_ARA_ETIKETI, BELGESEL_ARA_YER_TUTUCU, CANLI_SINIFLARI_ETIKETI, DIL_ETIKETI, OYINATICI_ETIKETI, SON_IZLEDIKLERIN_ETIKETI, VIDEO_KAYNAGI_ETIKETI,
BOLGE_SECENEKLERI_ETIKETI, DUELLO_SECENEKLERI_ETIKETI, OYUN_KIPI_ETIKETI, PUAN_DURUMU_ETIKETI, ROZETLER_ETIKETI, SECENEKLER_ETIKETI,
BU_GRUPTAN_FREKANSI_ISLENENLER_BASLIGI, FREKANS_ETIKETI, GOZLEM_KAYDINI_AC_ETIKETI, KAYITLAR_ETIKETI, SECILI_KAYDIN_ANALIZI_ETIKETI, SINIFLANDIRMA_ETIKETI,
CANLI_SPEKTROGRAM_ETIKETI, KARSILASTIRILACAK_OLCUM_ETIKETI, OLCUM_ADI_ETIKETI, OLCUM_ADI_YER_TUTUCU, SPEKTRUM_SEKLI_KARSILASTIRMASI_ETIKETI,
BILESENLER_ETIKETI, BOLGE_DAGILIMI_ETIKETI, KESIF_YOLU_ILERLEMESI_ETIKETI, MASAUSTU_UYGULAMALARI_ETIKETI,
ETKILENEN_CANLI_ARA_ETIKETI, ETKILENEN_CANLI_ARA_YER_TUTUCU, ETKI_TURU_ETIKETI, ETKI_YOLU_ETIKETI,
BASLAT_ARA_YER_TUTUCU, CANLI_ARA_ETIKETI, MENUYU_KAPAT_ETIKETI,
DINLE_ETIKETI, KLASORLER_ETIKETI, OLCUMU_SIL_ETIKETI, SES_INDIR_BASLIK_METNI,
NOTU_SIL_ETIKETI, YENI_NOT_ETIKETI, YENI_NOT_YER_TUTUCU,
FREKANS_KADRANI_ETIKETI, UYKU_ZAMANLAYICISI_ETIKETI,
DAL_YOLU_ETIKETI, EKRAN_KORUYUCUDAN_CIK_ETIKETI, HEDEF_HAYVAN_ETIKETI, ISLENECEK_GRUP_ETIKETI, KOMUT_ETIKETI,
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

describe("giriş formu sabit metinleri", () => {
  it("başlık, sekme, grup ve gönder metinleri sabittir", () => {
    expect(GIRIS_BASLIK_METNI).toBe("Canlıların frekans işletim sistemine giriş");
    expect(SIFRE_SIFIRLAMA_BASLIK_METNI).toBe("Şifrenizi sıfırlama bağlantısı gönderelim");
    expect(YENI_SIFRE_BASLIK_METNI).toBe("Yeni şifrenizi belirleyin");
    expect(GIRIS_GRUP_ETIKETI).toBe("Giriş ya da kayıt");
    expect(KAYIT_OL_METNI).toBe("Kayıt ol");
    expect(GIRIS_BEKLE_METNI).toBe("Bekleyin…");
    expect(HESABIMI_OLUSTUR_METNI).toBe("Hesabımı oluştur");
    expect(SIFIRLAMA_GONDER_METNI).toBe("Sıfırlama bağlantısı gönder");
    expect(SIFREMI_SIFIRLA_METNI).toBe("Şifremi sıfırla");
    expect(GIRISE_DON_METNI).toBe("Giriş ekranına dön");
  });

  it("alan etiket ve ipuçları sabittir", () => {
    expect(SIFRE_METNI).toBe("Şifre");
    expect(SIFRENIZ_IPUCU_METNI).toBe("Şifreniz");
    expect(SIFRE_IPUCU_METNI).toBe("En az 8 karakter");
    expect(SIFRE_TEKRAR_IPUCU_METNI).toBe("Şifrenizi yineleyin");
    expect(KAYIT_IPUCU_METNI).toBe("En az 8 karakter; uzun ve akılda kalıcı bir tümce önerilir.");
    expect(GIZLE_METNI).toBe("Gizle");
    expect(GOSTER_METNI).toBe("Göster");
  });

  it("ileti metinleri sabittir", () => {
    expect(SIFRE_SIFIRLANAMADI_METNI).toBe("Şifre sıfırlanamadı.");
    expect(SIFRE_SIFIRLANDI_METNI).toBe("Şifreniz sıfırlandı. Yeni şifrenizle giriş yapın.");
    expect(GIRIS_ISTEK_ALINAMADI_METNI).toBe("İstek alınamadı.");
    expect(SIFIRLAMA_EPOSTA_METNI).toBe("E-posta sistemde kayıtlıysa başında şifre sıfırlama bağlantısı olan bir e-posta gönderildi. Bağlantı 1 saat geçerlidir.");
    expect(GIRIS_YAPILAMADI_METNI).toBe("Giriş yapılamadı. Yeniden deneyin.");
    expect(SUNUCU_ULASILAMADI_METNI).toBe("Sunucuya ulaşılamadı. Bağlantınızı denetleyip yeniden deneyin.");
    expect(MISAFIR_GIRIS_ACILAMADI_METNI).toBe("Misafir girişi açılamadı. Yeniden deneyin.");
    expect(HESAP_AYARLARI_METNI).toBe("Hesap ayarları");
  });
});

describe("ayar bölüm başlıkları", () => {
  it("başlıklar sabittir", () => {
    expect(AYAR_BASLIK_HESAP).toBe("Hesap");
    expect(AYAR_BASLIK_VERI_YEDEGI).toBe("Veri yedeği");
    expect(AYAR_BASLIK_TEMA).toBe("Tema");
    expect(AYAR_BASLIK_HATIRLATMA).toBe("Hatırlatma");
    expect(AYAR_BASLIK_DUVAR).toBe("Duvar kağıdı");
    expect(AYAR_BASLIK_ARSIV).toBe("Arşiv");
    expect(AYAR_BASLIK_SES_GORUNUM).toBe("Ses ve görünüm");
    expect(AYAR_BASLIK_VERI_KAYNAKLARI).toBe("Veri kaynakları");
    expect(ACIK_OTURUMLAR_METNI).toBe("Açık oturumlar");
    expect(OTURUMLAR_YUKLENIYOR_METNI).toBe("Oturumlar yükleniyor…");
  });
});

describe("ayar anahtarı metinleri", () => {
  it("etiket ve açıklamalar sabittir", () => {
    expect(SES_DUZEYI_METNI).toBe("Ses düzeyi");
    expect(HAZIR_BANT_TOGGLE_ACIKLAMASI).toBe("Arşiv'de hazır aralık (İnsan kulağı vb.) seçince uyumlu bant süzgecini de uygular. Tercih bu cihazda saklanır; paylaşılan bağlantıdaki değer oturumluk olarak önceliklidir.");
    expect(TOGGLE_ACILIS_ETIKETI).toBe("Açılış ekranı");
    expect(TOGGLE_ACILIS_ACIKLAMASI).toBe("Her yeni oturumda TınıOS başlangıç ekranı gösterilir.");
    expect(TOGGLE_HAREKET_ETIKETI).toBe("Hareketi azalt");
    expect(TOGGLE_HAREKET_ACIKLAMASI).toBe("Portre titreşimi ve pencere animasyonları durur.");
    expect(TOGGLE_SESLI_ONAY_ETIKETI).toBe("Geçici işaretlerde sesli onay");
    expect(TOGGLE_SESLI_ONAY_ACIKLAMASI).toBe("Sürükleme özeti, odak halkası veya satır vurgusu Esc ile (özet ayrıca × ile) kapatılınca kısa bir onay okunur. Kendiliğinden kapanışta ses çıkmaz; tercih bu cihazda saklanır.");
    expect(TOGGLE_KISA_SESLI_ONAY_ETIKETI).toBe("Kısa sesli onay");
    expect(TOGGLE_KISA_SESLI_ONAY_ACIKLAMASI).toBe("Açıksa onaylar duruma özel metin yerine yalnızca “Tamam.” okunur.");
  });
});

describe("giriş formu alan metinleri", () => {
  it("etiket, ipucu ve düğme metinleri sabittir", () => {
    expect(ADINIZ_METNI).toBe("Adınız");
    expect(ADINIZ_IPUCU_METNI).toBe("ör. Elif Deniz");
    expect(EPOSTA_ETIKETI).toBe("E-posta");
    expect(EPOSTA_IPUCU_METNI).toBe("ornek@eposta.com");
    expect(SIFREMI_UNUTTUM_METNI).toBe("Şifremi unuttum");
    expect(MISAFIR_GEZ_METNI).toBe("Misafir olarak gez");
    expect(YA_DA_METNI).toBe("ya da");
    expect(MISAFIR_ADI).toBe("Misafir");
    expect(HARITA_IPUCU_YAYIN_GECIKMESI_MS).toBe(250);
  });
});

describe("giriş alt metinleri", () => {
  it("alt bilgi ve statik sürüm notu sabittir", () => {
    expect(GIRIS_ALT_METNI).toBe("Hesabınızla notlarınız, favorileriniz ve ölçümleriniz kullandığınız cihaza bağlı kalmaz. Misafir olarak biriktirdikleriniz, giriş yaptığınızda hesabınıza taşınır.");
    expect(STATIK_NOT_METNI).toBe("Bu, GitHub Pages statik sürümüdür: sunucu olmadığından hesap yalnızca bu tarayıcıda saklanır ve verileriniz cihazınızda kalır.");
  });
});

describe("bölüm açıklama metinleri", () => {
  it("tema, hatırlatma, duvar ve veri kaynakları metinleri sabittir", () => {
    expect(TEMA_ACIK_ETIKETI).toBe("Açık");
    expect(TEMA_KOYU_ETIKETI).toBe("Koyu");
    expect(TEMA_ACIKLAMASI).toBe("Pencere ve panellerin aydınlığı. Masaüstü kabuğu her temada koyu kalır; Belgesel ve Radyo kendi koyu tasarımlarını korur.");
    expect(HATIRLATMA_ACIKLAMASI).toBe("Açarsanız, her gün bir kez günün canlısı için bildirim alırsınız. Bildirim yalnızca TınıOS açıkken gelir; dokununca canlı dosyası açılır ve sesi çalar.");
    expect(HATIRLATMA_ACIK_METNI).toBe("Hatırlatma açık — kapatmak için dokunun");
    expect(HER_GUN_HATIRLAT_METNI).toBe("Her gün hatırlat");
    expect(BILDIRIM_DESTEKSIZ_METNI).toBe("Bu tarayıcı sistem bildirimlerini desteklemiyor.");
    expect(BILDIRIM_IZIN_RED_METNI).toBe("Bildirim izni tarayıcıda reddedilmiş; hatırlatma için adres çubuğundaki kilit simgesinden izin vermeniz gerekir.");
    expect(KENDI_SPEKTRUMUM_METNI).toBe("Kendi spektrumum");
    expect(DOKUM_HATIRLA_ETIKETI).toBe("Döküm seçimini cihazda hatırla");
    expect(DOKUM_HATIRLA_ACIKLAMASI).toBe("Açıkken ayar dökümünün açık/kapalı seçimi bu cihazda saklanır; kapalıyken seçim yalnızca oturumda hatırlanır.");
    expect(VERI_KAYNAKLARI_METNI).toContain("GBIF ve iNaturalist");
    expect(VERI_KAYNAKLARI_METNI).toContain("Web Speech API");
  });
});

describe("görev çubuğu sabit metinleri", () => {
  it("etiket ve durum metinleri sabittir", () => {
    expect(BASLAT_ETIKETI).toBe("Başlat");
    expect(ANA_EKRAN_ETIKETI).toBe("Ana ekran");
    expect(GOREV_CUBUGU_ETIKETI).toBe("Görev çubuğu");
    expect(BASLAT_MENUSU_ETIKETI).toBe("Başlat menüsü");
    expect(SESI_DURDUR_ETIKETI).toBe("Sesi durdur");
    expect(SES_DUZEYI_METNI).toBe("Ses düzeyi");
    expect(SAAT_AYARLAR_ETIKETI).toBe("Saat ve ayarlar");
    expect(RADYODA_AC_BASLIGI).toBe("Radyoda aç");
    expect(YUKLENIYOR_METNI).toBe("Yükleniyor");
    expect(KAYIT_CALIYOR_METNI).toBe("Kayıt çalıyor");
    expect(SESLI_KOMUT_ETIKETI).toBe("Sesli komut");
    expect(SESLI_KOMUT_DINLENIYOR_ETIKETI).toBe("Dinleniyor; durdurmak için dokunun");
    expect(SESLI_KOMUT_IPUCU_METNI).toBe("Sesli komut: “Tini, mavi balinayı aç” gibi söyleyin");
    expect(canliSayisiMetni(56)).toBe("56 canlı işlendi");
  });
});

describe("belgesel kitaplığı etiketleri", () => {
  it("oynatıcı, arama, dil, kaynak, sınıf ve son izledikler etiketleri sabittir", () => {
    expect(OYINATICI_ETIKETI).toBe("Oynatıcı");
    expect(BELGESEL_ARA_ETIKETI).toBe("Belgesel ara");
    expect(BELGESEL_ARA_YER_TUTUCU).toBe("Belgesel ara: karınca, balina, orman…");
    expect(DIL_ETIKETI).toBe("Dil");
    expect(VIDEO_KAYNAGI_ETIKETI).toBe("Video kaynağı");
    expect(CANLI_SINIFLARI_ETIKETI).toBe("Canlı sınıfları");
    expect(SON_IZLEDIKLERIN_ETIKETI).toBe("Son izlediklerin");
  });
});

describe("Frekans Avcısı etiketleri", () => {
  it("puan durumu, rozetler, oyun kipi ve seçenek etiketleri sabittir", () => {
    expect(PUAN_DURUMU_ETIKETI).toBe("Puan durumu");
    expect(ROZETLER_ETIKETI).toBe("Rozetler");
    expect(OYUN_KIPI_ETIKETI).toBe("Oyun kipi");
    expect(DUELLO_SECENEKLERI_ETIKETI).toBe("Düello seçenekleri");
    expect(SECENEKLER_ETIKETI).toBe("Seçenekler");
    expect(BOLGE_SECENEKLERI_ETIKETI).toBe("Bölge seçenekleri");
  });
});

describe("canlı dosyası etiketleri", () => {
  it("sınıflandırma, kayıtlar, gözlem, analiz, frekans ve grup başlığı sabittir", () => {
    expect(SINIFLANDIRMA_ETIKETI).toBe("Sınıflandırma");
    expect(KAYITLAR_ETIKETI).toBe("Kayıtlar");
    expect(GOZLEM_KAYDINI_AC_ETIKETI).toBe("Gözlem kaydını aç");
    expect(SECILI_KAYDIN_ANALIZI_ETIKETI).toBe("Seçili kaydın analizi");
    expect(FREKANS_ETIKETI).toBe("Frekans");
    expect(BU_GRUPTAN_FREKANSI_ISLENENLER_BASLIGI).toBe("Bu gruptan frekansı işlenenler");
  });
});

describe("Dinleme İstasyonu etiketleri", () => {
  it("spektrogram, ölçüm adı ve karşılaştırma etiketleri sabittir", () => {
    expect(CANLI_SPEKTROGRAM_ETIKETI).toBe("Canlı spektrogram");
    expect(OLCUM_ADI_ETIKETI).toBe("Ölçümün adı");
    expect(OLCUM_ADI_YER_TUTUCU).toBe("Neyi dinlediniz? (bahçedeki serçe)");
    expect(KARSILASTIRILACAK_OLCUM_ETIKETI).toBe("Karşılaştırılacak kayıtlı ölçüm");
    expect(SPEKTRUM_SEKLI_KARSILASTIRMASI_ETIKETI).toBe("Spektrum şekli karşılaştırması");
  });
});

describe("masaüstü etiketleri", () => {
  it("keşif yolu ilerlemesi, bölge dağılımı, uygulamalar ve bileşenler sabittir", () => {
    expect(KESIF_YOLU_ILERLEMESI_ETIKETI).toBe("Keşif yolu ilerlemesi");
    expect(BOLGE_DAGILIMI_ETIKETI).toBe("Bölge dağılımı");
    expect(MASAUSTU_UYGULAMALARI_ETIKETI).toBe("Masaüstü uygulamaları");
    expect(BILESENLER_ETIKETI).toBe("Bileşenler");
  });
});

describe("etki araştırması etiketleri", () => {
  it("etki yolu, etki türü ve canlı ara etiketleri sabittir", () => {
    expect(ETKI_YOLU_ETIKETI).toBe("Etki yolu");
    expect(ETKI_TURU_ETIKETI).toBe("Etki türü");
    expect(ETKILENEN_CANLI_ARA_ETIKETI).toBe("Etkilenen canlı ara");
    expect(ETKILENEN_CANLI_ARA_YER_TUTUCU).toBe("Canlı ara");
  });
});

describe("Başlat menüsü etiketleri", () => {
  it("canlı ara etiketi ve yer tutucusu ile kapat etiketi sabittir", () => {
    expect(CANLI_ARA_ETIKETI).toBe("Canlı ara");
    expect(BASLAT_ARA_YER_TUTUCU).toBe("Her canlıyı arayın: karınca, çınar, yunus…");
    expect(MENUYU_KAPAT_ETIKETI).toBe("Menüyü kapat");
  });
});

describe("canlı dosyası ve Dosyalar etiketleri", () => {
  it("Dinle bölümü, ses indirme başlığı, klasörler ve ölçümü sil sabittir", () => {
    expect(DINLE_ETIKETI).toBe("Dinle");
    expect(SES_INDIR_BASLIK_METNI).toBe("Ses dosyasını cihazınıza indirin");
    expect(KLASORLER_ETIKETI).toBe("Klasörler");
    expect(OLCUMU_SIL_ETIKETI).toBe("Ölçümü sil");
  });
});

describe("not bölümü etiketleri", () => {
  it("notu sil, yeni not etiketi ve yer tutucusu sabittir", () => {
    expect(NOTU_SIL_ETIKETI).toBe("Notu sil");
    expect(YENI_NOT_ETIKETI).toBe("Yeni not");
    expect(YENI_NOT_YER_TUTUCU).toBe("Dinlerken ne fark ettiniz?");
  });
});

describe("Radyo etiketleri", () => {
  it("uyku zamanlayıcısı ve frekans kadranı etiketleri sabittir", () => {
    expect(UYKU_ZAMANLAYICISI_ETIKETI).toBe("Uyku zamanlayıcısı");
    expect(FREKANS_KADRANI_ETIKETI).toBe("Frekans kadranı");
    expect(AYAR_BASLIK_HESAP).toBe("Hesap");
    expect(AYAR_BASLIK_VERI_YEDEGI).toBe("Veri yedeği");
  });
});

describe("son bileşen etiketleri", () => {
  it("Atlas, PetTalk, Yaşam Ağacı, ekran koruyucu ve uçbirim etiketleri sabittir", () => {
    expect(ISLENECEK_GRUP_ETIKETI).toBe("İşlenecek grup");
    expect(HEDEF_HAYVAN_ETIKETI).toBe("Hedef hayvan");
    expect(DAL_YOLU_ETIKETI).toBe("Dal yolu");
    expect(EKRAN_KORUYUCUDAN_CIK_ETIKETI).toBe("Ekran koruyucudan çık");
    expect(KOMUT_ETIKETI).toBe("Komut");
  });
});

describe("hesap menüsü etiketi", () => {
  it("görev çubuğu hesap menüsü etiketi sabittir", () => {
    expect(HESAP_MENUSU_ETIKETI).toBe("Hesap menüsü");
  });
});

describe("grup ve dal başlıkları", () => {
  it("dal üyeleri başlığı ve Atlas ölçümü başlığı sabittir", () => {
    expect(BU_DALDAN_FREKANSI_ISLENENLER_BASLIGI).toBe("Bu daldan frekansı işlenenler");
    expect(FREKANS_ATLASI_OLCUMU_BASLIGI).toBe("Frekans Atlası ölçümü");
  });
});

describe("Canlı Ekle formu metinleri", () => {
  it("başlık, alan etiketleri, ipuçları, yer tutucular ve düğme metinleri sabittir", () => {
    expect(ARSIVE_CANLI_EKLE_BASLIGI).toBe("Arşive canlı ekle");
    expect(ISTASYON_OLCUMU_AKTARILDI_METNI).toBe("İstasyon ölçümünüz aktarıldı: frekans değerlerini denetleyip adını ve grubunu doldurun.");
    expect(CANLI_EKLE_ACIKLAMASI).toBe("Frekans aralığını yazın; ses modeli ve frekans portresi kendiliğinden oluşur. Eklediğiniz canlıyı yalnızca bu tarayıcıda siz görürsünüz.");
    expect(ADI_ETIKETI).toBe("Adı");
    expect(ADI_YER_TUTUCU).toBe("Leylek");
    expect(LATINCE_ADI_ETIKETI).toBe("Latince adı");
    expect(LATINCE_ADI_IPUCU).toBe("Makale taraması için gerekli.");
    expect(LATINCE_ADI_YER_TUTUCU).toBe("Ciconia ciconia");
    expect(GRUP_ALAN_ETIKETI).toBe("Grup");
    expect(YASAM_ALANI_ETIKETI).toBe("Yaşam alanı");
    expect(YASAM_ALANI_YER_TUTUCU).toBe("Sulak alan");
    expect(FREKANS_HZ_BASLIGI).toBe("Frekans (Hz)");
    expect(EN_DUSUK_ETIKETI).toBe("En düşük");
    expect(BASKIN_ETIKETI).toBe("Baskın");
    expect(EN_YUKSEK_ETIKETI).toBe("En yüksek");
    expect(SESIN_BICIMI_ETIKETI).toBe("Sesin biçimi");
    expect(FOTOGRAF_ETIKETI).toBe("Fotoğraf");
    expect(FOTOGRAF_IPUCU).toBe("İsteğe bağlı. Yoksa frekans deseni çizilir.");
    expect(NASIL_URETILIYOR_ETIKETI).toBe("Nasıl üretiliyor");
    expect(NE_ISE_YARIYOR_ETIKETI).toBe("Ne işe yarıyor");
    expect(KIME_FAYDASI_VAR_BASLIGI).toBe("Kime faydası var");
    expect(INSANA_FAYDASI_ETIKETI).toBe("İnsana faydası");
    expect(KANIT_DUZEYI_ETIKETI).toBe("Kanıt düzeyi");
    expect(FAYDALANAN_CANLI_ETIKETI).toBe("Faydalanan canlı");
    expect(BU_CANLIYA_ETKISI_ETIKETI).toBe("Bu canlıya etkisi");
    expect(KAYNAK_BASLIGI_ETIKETI).toBe("Kaynak başlığı");
    expect(KAYNAK_BAGLANTISI_ETIKETI).toBe("Kaynak bağlantısı");
    expect(KAYNAK_BAGLANTISI_YER_TUTUCU).toBe("https://");
    expect(EKLENIYOR_METNI).toBe("Ekleniyor…");
    expect(ARSIVE_EKLE_METNI).toBe("Arşive ekle");
  });
});

describe("yer tutucu metinleri", () => {
  it("radyo Hz, yaşam ağacı ara, video bağlantısı ve niyet yer tutucuları sabittir", () => {
    expect(RADYO_HZ_YER_TUTUCU).toBe("432");
    expect(YASAM_AGACI_ARA_YER_TUTUCU).toBe("Karınca, sarıçam, Ursus…");
    expect(VIDEO_BAGLANTISI_ETIKETI).toBe("Video bağlantısı");
    expect(VIDEO_BAGLANTISI_YER_TUTUCU).toBe("https://www.youtube.com/watch?v=…");
    expect(NIYET_YER_TUTUCU).toBe("Örn. Mama zamanı, hadi gel…");
  });
});

describe("belgesel kitaplığı düğme ve durum metinleri", () => {
  it("tüm görünür metinler sabittir ve çıkarma etiketi başlıktan kurulur", () => {
    expect(TURKCE_SES_ALTYAZIYLA_IZLE_METNI).toBe("Türkçe ses ve altyazıyla izle");
    expect(KAPAT_METNI).toBe("Kapat");
    expect(BUTUN_DILLER_SECENEGI).toBe("Bütün diller");
    expect(TURKCE_SES_ALTYAZI_SECENEGI).toBe("Türkçe ses ya da altyazı");
    expect(INGILIZCE_SECENEGI).toBe("İngilizce");
    expect(BUTUN_KAYNAKLAR_SECENEGI).toBe("Bütün kaynaklar");
    expect(BAGLANTIYLA_EKLE_METNI).toBe("Bağlantıyla ekle");
    expect(BUTUN_SINIFLAR_METNI).toBe("Bütün sınıflar");
    expect(YENIDEN_DENE_METNI).toBe("Yeniden dene");
    expect(BELGESELLER_YUKLENIYOR_METNI).toBe("Belgeseller yükleniyor…");
    expect(VIDEO_ARSIVLERINDE_ARANIYOR_METNI).toBe("Video arşivlerinde aranıyor…");
    expect(AKRABA_BELGESELLER_NOTU).toBe("Adı geçen bir belgesel bulunamadı. Aşağıda akrabalarının ve sınıfının belgeselleri var; YouTube’da bulduğunuz bir videoyu da “Bağlantıyla ekle” ile buraya alabilirsiniz.");
    expect(YAKIN_AKRABALARI_BASLIGI).toBe("Yakın akrabaları");
    expect(SUZGECLE_VIDEO_YOK_METNI).toBe("Bu süzgeçlerle video yok.");
    expect(ARSIVLERDE_CANLI_ARA_METNI).toBe("Arşivlerde canlı ara");
    expect(ARANIYOR_METNI).toBe("Aranıyor…");
    expect(YENI_BELGESEL_BULUNAMADI_METNI).toBe("Yeni bir belgesel bulunamadı.");
    expect(YOUTUBE_ARAMA_KAPALI_METNI).toBe("YouTube’un tamamında arama burada kapalı. YouTube’da arayıp beğendiğiniz videonun bağlantısını ekleyin; burada oynar.");
    expect(YOUTUBE_DAHA_FAZLASI_METNI).toBe("Aradığınızı bulamadınız mı? YouTube’da daha fazlası olabilir.");
    expect(YOUTUBE_DA_ARA_METNI).toBe("YouTube’da ara");
    expect(IZLENDI_ROZETI_METNI).toBe("İzlendi");
    expect(SINIFI_ETIKETI).toBe("Sınıfı");
    expect(SECIN_SECENEGI).toBe("Seçin");
    expect(DILI_ETIKETI).toBe("Dili");
    expect(TURKCE_SECENEGI).toBe("Türkçe");
    expect(TURKCE_ALTYAZI_SECENEGI).toBe("Türkçe altyazı");
    expect(BILMIYORUM_SECENEGI).toBe("Bilmiyorum");
    expect(DENETLENIYOR_METNI).toBe("Denetleniyor…");
    expect(EKLE_IZLE_METNI).toBe("Ekle ve izle");
    expect(VIDEO_EKLE_ACIKLAMASI).toBe("YouTube videosu ya da oynatma listesi, Dailymotion, Vimeo ve Archive.org bağlantıları çalışır. Eklediğiniz video yalnızca bu tarayıcıda görünür.");
    expect(OYNATMA_LISTESI_ETIKETI).toBe("Oynatma listesi");
    expect(videoListedenCikarEtiketi("Karga Belgeseli")).toBe("Karga Belgeseli videosunu listeden çıkar");
  });
});

describe("QR paylaşım metinleri", () => {
  it("düğme, açıklama, durum metinleri ve etiket yardımcıları sabittir", () => {
    expect(QR_ILE_PAYLAS_METNI).toBe("QR ile paylaş");
    expect(QR_ACIKLAMASI).toBe("Telefon kamerasıyla okutun; aynı canlı dosyası açılır.");
    expect(KOD_URETILIYOR_METNI).toBe("Kod üretiliyor…");
    expect(KOPYALANDI_METNI).toBe("Kopyalandı");
    expect(BAGLANTI_KOPYALANAMADI_METNI).toBe("Bağlantı kopyalanamadı; adresi elle kopyalayın.");
    expect(paylasimKoduEtiketi("Mavi Balina")).toBe("Mavi Balina paylaşım kodu");
    expect(qrKoduEtiketi("Mavi Balina")).toBe("Mavi Balina bağlantısının QR kodu");
  });
});

describe("Hayvan Dili düğme ve etiket metinleri", () => {
  it("tüm düğme, etiket ve yorum metinleri sabittir", () => {
    expect(HANGI_HAYVANA_SESLENIYORSUNUZ_METNI).toBe("Hangi hayvana sesleniyorsunuz?");
    expect(NE_SOYLEMEK_ISTIYORSUNUZ_METNI).toBe("Ne söylemek istiyorsunuz? (yalnızca notunuz için)");
    expect(KAYDI_BITIR_METNI).toBe("Kaydı bitir");
    expect(KONUSMANIZI_KAYDEDIN_METNI).toBe("Konuşmanızı kaydedin (5 sn)");
    expect(DINLENIYOR_PERDE_ETIKETI).toBe("Dinleniyor… perde:");
    expect(KAYDIN_ORTANCA_PERDESI_ETIKETI).toBe("Kaydınızın ortanca perdesi:");
    expect(BANDINA_ORANI_METNI).toBe("bandına oranı ×");
    expect(NOTUNUZ_ETIKETI).toBe("Notunuz:");
    expect(NIYET_NOTU_DEVAMI).toBe(" — hayvan bu kelimeleri değil, sesinizin perdesi ve duygusunu algılar.");
    expect(DINLEMEYI_BITIR_METNI).toBe("Dinlemeyi bitir");
    expect(HAYVANI_DINLE_METNI).toBe("Hayvanı dinle (5 sn)");
    expect(DOSYA_OLCMEK_ISTASYON_METNI).toBe("Dosya ölçmek için Dinleme İstasyonu");
    expect(OLCUM_BASKIN_PERDE_ETIKETI).toBe("Ölçüm: baskın perde");
    expect(IPUCU_ETIKETI).toBe("İpucu:");
    expect(PUANINIZ_ETIKETI).toBe("Puanınız:");
    expect(DOGRU_METNI).toBe("doğru");
    expect(ILK_SORUYU_BASLAT_METNI).toBe("İlk soruyu başlat");
    expect(SESI_YENIDEN_DINLE_METNI).toBe("Sesi yeniden dinle");
    expect(YENI_SORU_METNI).toBe("Yeni soru");
    expect(SIRA_SENDE_ETIKETI).toBe("Sıra sende:");
    expect(TAKLIT_CUMLESI).toBe(" sesini taklit edin. Perdeniz hedefe ne kadar yakın ölçülür.");
    expect(TAKLIDIMI_OLC_METNI).toBe("Taklidimi ölç (3 sn)");
    expect(SIZIN_ORTANCA_PERDENIZ_ETIKETI).toBe("Sizin ortanca perdeniz");
    expect(HEDEF_ETIKETI).toBe(", hedef");
    expect(PERDE_NEREDEYSE_AYNI_METNI).toBe(" — perda neredeyse aynı!");
    expect(PERDE_YAKIN_METNI).toBe(" — yakın; oktav farkına dikkat edin (insan sesi genelde hedefte bir oktav pes kalır).");
    expect(PERDE_UZAK_METNI).toBe(" — uzak; hedef perdeyi önce dinleyip boyundaki titreşimi izleyin.");
    expect(taklitPuanEtiketi(85)).toBe("puanınız 85/100");
  });
});

describe("canlı dosyası düğme ve durum metinleri", () => {
  it("tüm düğme, başlık ve durum metinleri sabittir", () => {
    expect(YASAM_AGACINA_DON_METNI).toBe("Yaşam Ağacı’na dön");
    expect(ARSIVDE_ISLENDI_ETIKETI).toBe("Bu tür arşivde ayrıntılı olarak işlendi:");
    expect(ARSIV_DOSYASINI_AC_METNI).toBe("Arşiv dosyasını aç");
    expect(KAYIT_COZULEMEDI_METNI).toBe("Bu kayıt bu tarayıcıda çözümlenemedi. Listeden başka bir kayıt seçin.");
    expect(KAYITTA_SES_YOK_METNI).toBe("Kayıtta ölçülebilir bir ses bulunamadı.");
    expect(ULTRASONIK_KAYIT_NOTU).toBe("Bu grup ultrasesle seslenir; tarayıcı kaydı duyulabilir aralığa indirdiği için burada ölçülemez. Frekans Atlası uygun kayıtları sunucuda gerçek hızında ölçer.");
    expect(BASKIN_FREKANS_ETIKETI).toBe("Bu kayıtta baskın frekans");
    expect(EN_GUCLU_FREKANS_ETIKETI).toBe("Bu kayıtta en güçlü frekans");
    expect(ARASINDA_DOLASIYOR_ETIKETI).toBe(" arasında dolaşıyor.");
    expect(SES_ARKA_PLAN_NOTU).toBe(" Ses arka plandan net ayrışmıyor; bu değer uğultu ya da rüzgâr olabilir.");
    expect(OLCUMU_KAYDET_METNI).toBe("Ölçümü kaydet");
    expect(TEK_FREKANSI_YOK_METNI).toBe("Tek bir frekansı yok");
    expect(OLCULUYOR_METNI).toBe("Ölçülüyor…");
    expect(FREKANS_VERISI_YOK_METNI).toBe("Frekans verisi yok");
    expect(GRUP_NOTU_METNI).toBe("Bu bir grup; içindeki her canlı başka frekanslar kullanır. Bir türünü seçin ya da kayıtları dinleyin.");
    expect(GUVENILIR_OLCUM_YOK_METNI).toBe("Bu canlı için henüz güvenilir bir ölçümümüz yok. Adı bilinen türlerin çoğu hiç dinlenmedi.");
    expect(ISTASYONU_AC_METNI).toBe("Dinleme İstasyonu’nu aç");
    expect(AKRABALARINDAN_BILINENLER_BASLIGI).toBe("Akrabalarından bilinenler");
    expect(AKRABA_BULGULAR_NOTU).toBe("Ait olduğu gruplar için yayımlanmış bulgular. Bu türde doğrulanmış sayılmaz.");
    expect(INSAN_FAYDA_YOK_NOTU).toBe("Bu türün sesinin insana faydasını gösteren bir bulgu arşivimizde yok. Aşağıdaki makale taramasıyla araştırabilirsiniz.");
    expect(ANSIKLOPEDI_OZETI_BASLIGI).toBe("Ansiklopedi özeti");
    expect(VIKIPEDI_DE_OKU_METNI).toBe("Vikipedi’de oku");
    expect(KAYIT_INDIRILIYOR_METNI).toBe("Kayıt indiriliyor ve ölçülüyor…");
    expect(TUR_METNI).toBe("Tür");
  });
});

describe("Araştırma Paneli metinleri", () => {
  it("başlık, filtre seçenekleri, istatistik etiketleri ve notlar sabittir", () => {
    expect(ARASTIRMA_PANELI_BASLIGI).toBe("Araştırma Paneli");
    expect(GORUNUM_ETIKETI).toBe("Görünüm");
    expect(VERI_HARITASI_SECENEGI).toBe("Veri haritası");
    expect(DIGER_CANLILARA_SECENEGI).toBe("Diğer canlılara");
    expect(TUM_ETKI_YOLLARI_SECENEGI).toBe("Tüm etki yolları");
    expect(DOGRUDAN_DINLEYEREK_SECENEGI).toBe("Doğrudan (dinleyerek)");
    expect(DOLAYLI_SECENEGI).toBe("Dolaylı (ekosistem, besin)");
    expect(UYARI_SECENEGI).toBe("Uyarı");
    expect(BILIMSEL_SECENEGI).toBe("Bilimsel");
    expect(YOK_SECENEGI).toBe("Yok");
    expect(TUM_ETKILER_SECENEGI).toBe("Tüm etkiler");
    expect(YARAR_GORENLER_SECENEGI).toBe("Yarar görenler");
    expect(ZARAR_GORENLER_SECENEGI).toBe("Zarar görenler");
    expect(TEPKI_VERENLER_SECENEGI).toBe("Tepki verenler");
    expect(KANIT_NOTU).toBe("Kanıt gücüne göre sıralı. Hiçbir ses tedavi olarak önerilmiyor.");
    expect(KANIT_DUZEYLERI_METNI).toBe("Kanıt düzeyleri");
    expect(ETKI_BULUNAMADI_METNI).toBe("Bu aramaya uyan bir etki yok.");
    expect(VERI_HARITASI_ACIKLAMASI).toBe("“Bütün canlılar” ne demek? Adı konmuş tür sayısı milyonlarla ölçülüyor; frekansı bilinenler bunun çok küçük bir parçası. Harita bu boşluğu gösteriyor.");
    expect(KURESEL_SAYILAR_YUKLENIYOR_METNI).toBe("Küresel sayılar toplanıyor…");
    expect(ALEM_ETIKETI).toBe("Âlem");
    expect(TUR_ADI_ETIKETI).toBe("Tür adı");
    expect(SESLI_TUR_ETIKETI).toBe("Sesli tür");
    expect(HER_1000_TURDEN_DINLENEN_ETIKETI).toBe("Her 1.000 türden dinlenen");
    expect(ARSIVDE_ETIKETI).toBe("Arşivde");
    expect(ACILABILEN_TUR_ADI_ETIKETI).toBe("Açılabilen tür adı");
    expect(GBIF_OMURGA_ETIKETI).toBe("GBIF omurga taksonomisi");
    expect(SES_KAYDI_OLAN_TUR_ETIKETI).toBe("Ses kaydı olan tür");
    expect(INATURALIST_ETIKETI).toBe("iNaturalist");
    expect(ATLASTA_OLCULEN_TUR_ETIKETI).toBe("Atlasta ölçülen tür");
    expect(KAYITLARDAN_OTOMATIK_OLCUM_ETIKETI).toBe("Kayıtlardan otomatik ölçüm");
    expect(KAYNAKLARIYLA_ISLENEN_ETIKETI).toBe("Kaynaklarıyla işlenen");
    expect(TINIos_ARSIVI_ETIKETI).toBe("TınıOS arşivi");
    expect(CUBUK_NOTU_ILK).toBe("Çubuk 1.000’de 10’da dolar. Sayılar");
    expect(TARIH_ALINDI_NOTU).toBe("tarihinde alındı. Bitki ve mantar gözlemlerindeki kayıtlar çoğunlukla ortam sesidir.");
    expect(HENUZ_ADI_KONMAMIS_ILK).toBe("Henüz adı konmamış canlılar daha da fazla: yaklaşık 8,7 milyon ökaryot türü olduğu (");
    expect(MIKROP_NOT_ORAT).toBe("), mikrop türlerinin ise 1 trilyonu bulabileceği (");
    expect(TAHMIN_NOT_SON).toBe(") tahmin ediliyor. Evrende yaşam olduğunu bildiğimiz tek yer Dünya.");
    expect(BOSLUGU_KAPAT_METNI).toBe("Boşluğu kapat: Frekans Atlası");
    expect(YASAM_AGACINI_GEZ_METNI).toBe("Yaşam Ağacı’nda gez");
    expect(KENDINIZ_DINLEYIN_METNI).toBe("Kendiniz dinleyin ve ölçün");
  });
});

describe("Yöntem bilgisi metinleri", () => {
  it("başlıklar, kaynak açıklamaları ve kanıt düzeyleri sabittir", () => {
    expect(YONTEM_BASLIK_SES_GERCEK).toBe("Duyduğunuz ses ne kadar gerçek?");
    expect(YONTEM_BASLIK_UC_KAYNAK).toBe("Bir sayının üç ayrı kaynağı");
    expect(YONTEM_BASLIK_TEK_KOD).toBe("Bir canlının tek bir “kodu” yoktur");
    expect(YONTEM_BASLIK_BELGESEL).toBe("Belgeseller");
    expect(YONTEM_BASLIK_GUVENLI).toBe("Güvenli dinleme");
    expect(GERCEK_KAYIT_ETIKETI).toBe("Gerçek kayıt");
    expect(SES_MODELI_ETIKETI).toBe("Ses modeli");
    expect(SAF_TON_ETIKETI).toBe("Saf ton");
    expect(ARSIVDE_ISLENMIS_ETIKETI).toBe("Arşivde işlenmiş");
    expect(KAYITTAN_OTOMATIK_OLCUM_ETIKETI).toBe("Kayıttan otomatik ölçüm");
    expect(ATLAS_OLCUMU_ETIKETI).toBe("Atlas ölçümü");
    expect(AKRABA_BILGISI_ETIKETI).toBe("Akraba bilgisi");
    expect(GERCEK_KAYIT_ACIKLAMASI).toBe("Wikimedia Commons’taki açık lisanslı arazi kayıtları. Bazıları duyulabilsin diye hızlandırılmış ya da yavaşlatılmıştır; sayfasında yazar.");
    expect(SES_MODELI_ACIKLAMASI).toBe("Yayımlanmış frekans ve ritim bilgisinden bilgisayarda kurulan ses. Canlının sesinin yaklaşık bir taslağıdır, kaydı değildir.");
    expect(SAF_TON_ACIKLAMASI).toBe("Yalnızca baskın frekans. İnsan 20 Hz’in altını ve 20 kHz’in üstünü duyamadığı için bu tonlar ikiye katlanarak ya da bölünerek duyulur aralığa taşınır.");
    expect(ARSIVDE_ISLENMIS_ACIKLAMASI).toBe("Kaynaklarına bağlantı verilen, elle işlenen canlılar. Sayı her zaman ses değildir: titreşim, kamçı dönüşü ya da algılanan frekans olabilir; başlığın altında yazar.");
    expect(KAYITTAN_OTOMATIK_OLCUM_ACIKLAMASI).toBe("Dünyadaki gönüllü kayıtlarından hesaplanır: kaydın her anında uğultudan ayrışan ses bulunur, sonra zaman içinde en baskın frekans alınır. Saha kayıtlarının pes bölgesi çoğunlukla rüzgâr ve motor uğultusudur; bu yüzden ötücü kuş, çekirge, ağustos böceği ve kemirgenlerde 1 kHz’in, diğerlerinde 200 Hz’in altına bakılmaz, sürekli pes tonlar da arka plan sayılır. Yarasalar yalnızca yüksek hızlı kayıtlardan ölçülür. Kayıtta başka bir canlı baskınsa değer yanlış çıkabilir.");
    expect(ATLAS_OLCUMU_ACIKLAMASI).toBe("Frekans Atlası’nın sunucuda, tek bir kayıttan yaptığı otomatik ölçüm. Arka plandan ayrışmayanlar haritaya alınmaz.");
    expect(AKRABA_BILGISI_ACIKLAMASI).toBe("Türün ait olduğu grup için yayımlanmış bulgu. O tür için ölçüm sayılmaz.");
    expect(YONTEM_FREKANS_YOK_NOTU).toBe("Hiçbiri yoksa “Frekans verisi yok” yazar. Uydurma değer üretilmez.");
    expect(KANIT_DUZEYLERI_NOTU).toBe("Düzeyleri bu arşivi hazırlarken kaynakları okuyarak biz verdik; resmî bir sınıflama değildir. Kaynaklara her canlının sayfasından ulaşabilirsiniz.");
    expect(TEK_KOD_ACIKLAMASI).toBe("Canlılar tek bir frekans yaymaz; sesleri bir aralığa yayılır, bireye, yaşa ve sıcaklığa göre değişir. Gösterilen sayı en belirgin ya da en çok bildirilen frekanstır. Bitki ve maya gibi canlılarda ölçülen şey ses değil, titreşim ya da algılanan frekans olabilir; sayfasında belirtilir.");
    expect(BELGESEL_YONTEM_ACIKLAMASI).toBe("Belgesel arşivi; YouTube, Dailymotion ve Archive.org’daki filmleri canlı sınıflarına ayırır ve kendi oynatıcılarında gösterir. Katalog elle seçildi, her videonun oynatılabildiği denetlendi; içeriklerinin bilimsel doğruluğu tek tek incelenmedi. Archive.org videolarının altyazısı Türkçeye çevrilip Türkçe seslendirilebilir; diğer kaynaklarda videonun kendi altyazı ve ses seçenekleri kullanılır.");
    expect(GUVENLI_DINLEME_METNI).toBe("Sesi düşük açıp yavaşça yükseltin. Tiz ve sürekli tonları kulaklıkla uzun süre dinlemeyin. Buradaki sesler tedavi yerine geçmez.");
    expect(KANIT_DUZEYI_3_ACIKLAMASI).toBe("Etki tarımda ya da klinikte yerleşik; birbirini destekleyen çok sayıda çalışma var.");
    expect(KANIT_DUZEYI_2_ACIKLAMASI).toBe("Kontrollü deney ya da derleme var; etki kısa süreli, dolaylı veya her koşulda doğrulanmamış.");
    expect(KANIT_DUZEYI_1_ACIKLAMASI).toBe("Küçük, erken ya da dolaylı çalışmalar. Umut verici olabilir, karar vermeye yetmez.");
    expect(KANIT_DUZEYI_0_ACIKLAMASI).toBe("Arşivde dayanak yok ya da iddia sınandı ve doğrulanmadı.");
  });
});

describe("işletim kabuğu metinleri", () => {
  it("bulunamadı iletisi, sağ tık menüsü metinleri ve OS adı sabittir", () => {
    expect(CANLI_BULUNAMADI_METNI).toBe("Bu canlı bu tarayıcıda bulunamadı.");
    expect(ARSIVI_AC_METNI).toBe("Arşivi aç");
    expect(OS_ADI).toBe("TınıOS");
    expect(CANLI_ARA_MENU_METNI).toBe("Canlı ara…");
    expect(DUVAR_KAGIDINI_DEGISTIR_METNI).toBe("Duvar kağıdını değiştir");
    expect(TUMUNU_KUCULT_METNI).toBe("Tümünü küçült");
    expect(PENCERELERI_DIZ_METNI).toBe("Pencereleri diz");
    expect(UCBIRIMI_AC_METNI).toBe("Uçbirimi aç");
    expect(AYARLAR_MENU_METNI).toBe("Ayarlar");
    expect(sonDinledigimiCalEtiketi("Mavi Balina")).toBe("Son dinlediğimi çal (Mavi Balina)");
  });
});

describe("Dinleme İstasyonu görünür metinleri", () => {
  it("başlık, düğme, bölüm ve lejant metinleri sabittir", () => {
    expect(ISTASYON_BASLIGI).toBe("Dinleme İstasyonu");
    expect(SPEKTRUMU_INDIR_METNI).toBe("Spektrumu indir (PNG)");
    expect(DUVAR_KAGIDI_YAP_METNI).toBe("Duvar kağıdı yap");
    expect(SES_DOSYASI_SECIN_METNI).toBe("Ses dosyası seçin");
    expect(DOSYADA_SES_YOK_METNI).toBe("Dosyada ölçülebilir bir ses bulunamadı.");
    expect(CANLI_OLARAK_EKLE_METNI).toBe("Canlı olarak ekle");
    expect(OLCUM_AKTARILDI_METNI).toBe("Ölçüm değerleri Canlı Ekle formuna aktarıldı; adını ve grubunu doldurmanız yeterli.");
    expect(AYNI_FREKANS_BASLIGI).toBe("Aynı frekansta yaşayanlar");
    expect(AYNI_FREKANS_NOTU).toBe("Bu bir tür tanıma değildir; yalnızca frekansı yakın olan arşiv canlıları.");
    expect(KAYDEDILMIS_OLCUM_BASLIGI).toBe("Kaydedilmiş ölçümle karşılaştır");
    expect(OLCUM_SECIN_SECENEGI).toBe("Ölçüm seçin…");
    expect(KIRMIZI_BU_OLCUM_ETIKETI).toBe("Kırmızı: bu ölçüm");
    expect(KESIKLI_GRI_ETIKETI).toBe("· Kesikli gri:");
  });
});

describe("Frekans Avcısı görünür metinleri", () => {
  it("başlık, puan etiketleri, düğme ve geri bildirim metinleri sabittir", () => {
    expect(AVCI_BASLIGI).toBe("Frekans Avcısı");
    expect(AVCI_ACIKLAMASI).toBe("Sesi dinleyin, canlıyı ya da bölgesini tahmin edin. Kulak + hafıza çalışır.");
    expect(AVCI_SORU_YOK_NOTU).toBe("Kaydı ve görseli olan yeterli canlı bulunamadığı için soru üretilemiyor.");
    expect(DOGRU_ETIKETI).toBe("Doğru");
    expect(YANLIS_ETIKETI).toBe("Yanlış");
    expect(SERI_ETIKETI).toBe("Seri");
    expect(EN_IYI_SERI_ETIKETI).toBe("En iyi seri");
    expect(PUANI_SIFIRLA_METNI).toBe("Puanı sıfırla");
    expect(A_SESINI_CAL_METNI).toBe("A sesini çal");
    expect(B_SESINI_CAL_METNI).toBe("B sesini çal");
    expect(DUELLO_A_SESI).toBe("Düello — A sesi");
    expect(DUELLO_B_SESI).toBe("Düello — B sesi");
    expect(DURDUR_METNI).toBe("Durdur");
    expect(DUELLO_SORUSU_METNI).toBe("İki sesi de dinleyin: hangisi daha pes?");
    expect(DOGRU_UNLEMI_METNI).toBe("Doğru! ");
    expect(DEGIL_METNI).toBe("Değil. ");
    expect(SONRAKI_SORU_METNI).toBe("Sonraki soru");
  });
});

describe("canlı dosyası görünür metinleri", () => {
  it("portre açıklaması, düğmeler, başlıklar ve yardımcılar sabittir", () => {
    expect(PORTRE_ACIKLAMASI).toBe("Çizgilerin sıklığı frekansı izler: tizleştikçe dalgalar sıklaşır. Ses çalarken portre titreşir. ");
    expect(FOTOGRAF_IKI_NOKTA_ETIKETI).toBe("Fotoğraf:");
    expect(FREKANS_PORTRESI_SECENEGI).toBe("Frekans portresi");
    expect(SES_TURU_ETIKETI).toBe("Ses türü");
    expect(SESI_INDIR_METNI).toBe("Sesi indir");
    expect(KAYITTA_OLCTUGUMUZ_BASKIN_ETIKETI).toBe("Bu kayıtta ölçtüğümüz baskın frekans:");
    expect(KAYIT_ETIKETI).toBe("Kayıt:");
    expect(ARALIGI_ETIKETI).toBe("Aralığı");
    expect(INSAN_KULAGI_ARALIGI_NOTU).toBe(". Açık yeşil bölüm insan kulağının aralığı.");
    expect(DUZEYLER_NE_DEMEK_METNI).toBe("Düzeyler ne demek?");
    expect(HANGI_CANLILARI_ETKILIYOR_BASLIGI).toBe("Hangi canlıları etkiliyor");
    expect(SES_ETKISI_GOSTERILMEDI_METNI).toBe("Bu sesin başka canlılara etkisi arşivde gösterilmedi.");
    expect(NASIL_OLUSUYOR_BASLIGI).toBe("Nasıl oluşuyor");
    expect(SINIFLANDIRMA_KAYITLAR_METNI).toBe("Sınıflandırma ve dünyadan kayıtlar");
    expect(SIL_METNI).toBe("Sil");
    expect(VAZGEC_METNI).toBe("Vazgeç");
    expect(EKLEDIGIM_CANLIYI_SIL_METNI).toBe("Eklediğim bu canlıyı sil");
    expect(kacKezDinledinizMetni(3)).toBe("Bu canlıyı 3 kez dinlediniz.");
    expect(canliSilOnayMetni("Mavi Balina")).toBe("Mavi Balina ve notları silinsin mi?");
  });
});

describe("Yaşam Ağacı görünür metinleri", () => {
  it("başlık, istatistik cümleleri, düğmeler ve yardımcılar sabittir", () => {
    expect(YASAM_AGACI_BASLIGI).toBe("Yaşam Ağacı");
    expect(ADI_KONMUS_ILK).toBe("Adı konmuş");
    expect(TUR_ACILABILIR_NOTU).toBe("tür açılabilir; bunların");
    expect(TANESININ_SES_KAYDI_NOTU).toBe("tanesinin ses kaydı var.");
    expect(AGAC_ACIKLAMASI).toBe("Ağaçtan hayvana, karıncadan bakteriye bilinen her canlıyı buradan açın.");
    expect(BUTUN_CANLILARDA_ARA_ETIKETI).toBe("Bütün canlılarda ara");
    expect(TUM_YASAM_METNI).toBe("Tüm yaşam");
    expect(BELGESELLERI_IZLE_METNI).toBe("Belgeselleri izle");
    expect(FREKANS_DOSYASINI_AC_METNI).toBe("Frekans dosyasını aç");
    expect(ALT_DALLAR_BASLIGI).toBe("Alt dallar");
    expect(BU_DALDA_DINLENEBILENLER_BASLIGI).toBe("Bu dalda sesi dinlenebilenler");
    expect(FREKANS_YAZANLAR_NOTU).toBe("Yanında frekans yazanlar Frekans Atlası’nda ölçüldü.");
    expect(enCokGozlenenMetni(12)).toBe(", en çok gözlenen 12 tanesi");
    expect(kayitEtiketi("1.240")).toBe("1.240 kayıt");
  });
});

describe("masaüstü kart metinleri", () => {
  it("kart başlıkları, durum metinleri, kategori etiketleri ve yardımcılar sabittir", () => {
    expect(KESIF_YOLUN_BASLIGI).toBe("Keşif yolun");
    expect(SIRADAKI_ETIKETI).toBe("Sıradaki:");
    expect(YOL_TAMAMLANDI_METNI).toBe("Yol tamamlandı; artık keşif size kalmış.");
    expect(TAMAMLANANLAR_ETIKETI).toBe("Tamamlananlar:");
    expect(DINLEME_PROFILIN_BASLIGI).toBe("Dinleme profilin");
    expect(HENUZ_DINLEME_YOK_METNI).toBe("Henüz dinleme yok. Bir canlı sesi açın; hangi bölgeyi sevdiğiniz burada biriksin.");
    expect(BASKIN_BOLGENIZ_ETIKETI).toBe("· baskın bölgeniz");
    expect(SON_7_GUN_BASLIGI).toBe("Son 7 gün");
    expect(HENUZ_HAREKET_YOK_METNI).toBe("Henüz hareket yok. Bir ses açın, belgesel izleyin ya da İstasyon’da ölçüm yapın.");
    expect(EN_COK_DINLEDIGINIZ_ETIKETI).toBe("En çok dinlediğiniz:");
    expect(DINLEME_KATEGORI_ETIKETI).toBe("Dinleme");
    expect(BELGESEL_KATEGORI_ETIKETI).toBe("Belgesel");
    expect(OLCUM_KATEGORI_ETIKETI).toBe("Ölçüm");
    expect(YENI_CANLI_KATEGORI_ETIKETI).toBe("Yeni canlı");
    expect(KARSILASTIRMA_KATEGORI_ETIKETI).toBe("Karşılaştırma");
    expect(SON_DINLEDIKLERIN_BASLIGI).toBe("Son dinlediklerin");
    expect(BUGUNUN_CANLISI_BASLIGI).toBe("Bugünün canlısı");
    expect(ACILABILEN_CANLI_TUR_ADI_ETIKETI).toBe("Açılabilen canlı türü adı");
    expect(ALINAMADI_METNI).toBe("Alınamadı");
    expect(AGACTAN_KARINCAYA_METNI).toBe("Ağaçtan karıncaya, bakteriden balinaya");
    expect(gorevSayisiEtiketi(3, 12)).toBe("3/12 görev");
    expect(dinlemeSayisiMetni("42")).toBe("42 dinleme");
    expect(hareketSayisiMetni("7")).toBe("7 hareket");
    expect(kezSayisiMetni("5")).toBe("(5 kez)");
    expect(sesiniCalEtiketi("Mavi Balina")).toBe("Mavi Balina sesini çal");
    expect(tanesininSesKaydiVarMetni("431")).toBe("431 tanesinin ses kaydı var");
  });
});

describe("Atlas, spektrogram, açılış ve uçbirim metinleri", () => {
  it("tüm başlık, durum ve dipnot metinleriyle yardımcılar sabittir", () => {
    expect(ATLAS_BASLIGI).toBe("Frekans Atlası");
    expect(ATLAS_ACIKLAMASI_ILK).toBe("Bir grup seçin; sistem sesli türlerin kayıtlarını tek tek indirip ölçer ve atlasa yazar.");
    expect(ATLAS_STATIK_NOTU).toBe("Statik sürümde kayıtlar sunucuda değil, bu cihazda saklanır; ölçüm yalnızca bu sekme açıkken sürer.");
    expect(ATLAS_SUNUCU_NOTU).toBe("Atlas herkes için saklanır. Pencere açık kaldıkça sürer: tür başına birkaç saniye, günde en çok 4.000 tür.");
    expect(DURAKLAT_METNI).toBe("Duraklat");
    expect(ISLEMEYI_BASLAT_METNI).toBe("İşlemeyi başlat");
    expect(TUR_OLCULDU_METNI).toBe("tür ölçüldü ·");
    expect(TUR_INCELENDI_METNI).toBe("tür incelendi");
    expect(ATLAS_YUKLENIYOR_METNI).toBe("Atlas yükleniyor…");
    expect(ATLAS_BOS_NOTU).toBe("Atlas henüz boş. “İşlemeyi başlat” ile ilk ölçümleri üretin.");
    expect(ATLAS_DIPNOT_ILK).toBe("Değerler tek bir gönüllü kaydından otomatik ölçülür ve yayımlanmış tür değeri değildir: kayıtta başka bir canlı baskınsa yanlış çıkabilir. Sesi uğultudan ayrışmayan türler ve");
    expect(TARAYICININ_METNI).toBe("tarayıcının");
    expect(SUNUCUNUN_METNI).toBe("sunucunun");
    expect(ACAMADIGI_KAYITLAR_NOTU).toBe("açamadığı (ör. M4A) kayıtlar haritaya alınmaz.");
    expect(SES_COZUMLENIYOR_METNI).toBe("Ses çözümleniyor…");
    expect(SES_COZULEMEDI_METNI).toBe("Bu ses bu tarayıcıda çözümlenemedi.");
    expect(FREKANS_KODU_ILK).toBe("Frekans kodu: soldan sağa zaman, aşağıdan yukarı");
    expect(DUYULAN_METNI).toBe("duyulan");
    expect(GERCEK_METNI).toBe("gerçek");
    expect(FREKANS_KODU_SON).toBe("frekans. Koyu yerler gür.");
    expect(ISLETIM_SLOGANI).toBe("Canlıların frekans işletim sistemi");
    expect(ATLAMAK_ICIN_TIKLAYIN_METNI).toBe("Atlamak için tıklayın");
    expect(CALISIYOR_METNI).toBe("çalışıyor…");
    expect(hataMetni(2)).toBe(" · 2 hata");
    expect(kaydiniCalEtiketi("Karga")).toBe("Karga kaydını çal");
    expect(dahaFazlaGosterMetni("120")).toBe("Daha fazla göster (120)");
  });
});

describe("Dossier, Dosyalar ve ortak parçalar metinleri", () => {
  it("başlık, not ve düğme metinleri ile gözlem yardımcısı sabittir", () => {
    expect(KORUMA_DURUMU_ETIKETI).toBe("Koruma durumu:");
    expect(FOTO_LISANS_NOTU).toBe("Fotoğrafın lisansı değiştirmeye izin vermediği için portre çizilmedi. ");
    expect(FREKANS_PORTRESI_NOTU).toBe("Frekans portresi: dalga sıklığı aşağıdaki değere göre. ");
    expect(PORTRE_NOTR_NOTU).toBe("Frekans henüz bilinmediği için portre nötr çizildi. ");
    expect(DUNYADAN_KAYITLAR_BASLIGI).toBe("Dünyadan kayıtlar");
    expect(BITKI_MANTAR_NOTU).toBe("Bitki ve mantar gözlemlerine eklenen kayıtlar çoğunlukla ortam sesidir; canlının kendi sesi olduğu doğrulanmadı. Frekans kodu olarak sayılmıyor.");
    expect(OLCUMLERI_INDIR_CSV_METNI).toBe("Ölçümleri indir (CSV)");
    expect(TONU_CAL_METNI).toBe("Tonu çal");
    expect(DUVAR_YAP_METNI).toBe("Duvar yap");
    expect(AC_METNI).toBe("Aç");
    expect(KLASOR_NOTU).toBe("Bu klasörler bu tarayıcıya bağlıdır; başka cihazda görünmez.");
    expect(NOTLARIM_BASLIGI).toBe("Notlarım");
    expect(KAYNAKLAR_ARASTIRMALAR_BASLIGI).toBe("Kaynaklar ve araştırmalar");
    expect(SES_YAYINI_YOK_NOTU).toBe("Europe PMC’de bu ad için ses yayını bulunamadı. Google Scholar’ı deneyin.");
    expect(YAKIN_CANLILAR_BASLIGI).toBe("Yakın frekanslı canlılar");
    expect(YAKIN_CANLILAR_NOTU).toBe("Zirve frekansı bu canlıya en yakın arşiv canlıları; adlarını tıklayarak dosyalarına geçin.");
    expect(gozlemMetni("1.240")).toBe("1.240 gözlem");
  });
});

describe("dinamik cümle şablonları", () => {
  it("kalan görünür metinler ve cümle yardımcıları sabittir", () => {
    expect(HAYVAN_DILI_BASLIGI).toBe("Hayvan Dili");
    expect(HAYVAN_DILI_ACIKLAMA_ILK).toBe("Konuşmanızı bir hayvanın frekans aralığına taşıyın, hayvanınızın sesini dinleyip olası anlamını yorumsal olarak öğrenin.");
    expect(HAYVAN_DILI_ACIKLAMA_ORTA).toBe("Buradaki yorumlar perde ve ritim kalıplarına dayanan");
    expect(EGITSEL_CIKARIMLAR_METNI).toBe("eğitsel çıkarımlardır");
    expect(HAYVAN_DILI_ACIKLAMA_SON).toBe("; gerçek bir çeviri ya da veteriner tanısı değildir.");
    expect(HAYVANLAR_KELIMELER_METNI).toBe("Hayvanlar kelimelerinizi anlamaz — perde hareketiniz ve sesinizin duygusu onlara ulaşır.");
    expect(SU_AN_ETIKETI).toBe("Şu an:");
    expect(SES_YOK_METNI).toBe("ses yok");
    expect(HAYVAN_DINLENIYOR_METNI).toBe("Hayvan dinleniyor…");
    expect(SURE_ETIKETI).toBe("· süre");
    expect(SN_ETIKETI).toBe("sn");
    expect(DARBE_ETIKETI).toBe("· darbe");
    expect(PERDE_YONU_ETIKETI).toBe("· perde yönü");
    expect(SESLI_ORAN_ETIKETI).toBe("· sesli oran %");
    expect(KALIP_UYGUNLUGU_ETIKETI).toBe("kalıp uygunluğu ~%");
    expect(DOGRU_UNLEM_METNI).toBe("Doğru!");
    expect(BASKIN_PERDE_PARENTEZ_ETIKETI).toBe("(baskın perde ~");
    expect(KAPALI_SECENEGI).toBe("Kapalı");
    expect(RADYO_UYKU_NOTU).toBe("Süre dolunca ses durur. Zamanlayıcı bu pencere açıkken işler.");
    expect(MIKROFON_HATA_METNI).toBe("Mikrofona erişilemedi. Tarayıcıda izin verin; önizleme penceresi izin vermiyorsa uygulamayı yeni sekmede açın ya da “Ses dosyası”nı kullanın.");
    expect(DUVAR_KAYDEDILEMEDI_METNI).toBe("Duvar kağıdı kaydedilemedi; tarayıcı deposu dolu olabilir.");
    expect(ISTASYON_NOT_ILK).toBe("Ses cihazınızdan çıkmaz; yalnızca kaydettiğiniz ölçüm saklanır (statik sürümde bu cihazda). Sıradan mikrofonlar yaklaşık");
    expect(DUYAMAZ_NOTU).toBe("üstünü duyamaz: yarasa ve bitki ultrasesi için özel mikrofon gerekir.");
    expect(SINIFINDAN_ETIKETI).toBe("Sınıfından:");
    expect(FREKANSI_ISLENMIS_BASLIGI).toBe("Frekansı işlenmiş canlılar");
    expect(DUNYADAKI_BUTUN_BASLIGI).toBe("Dünyadaki bütün canlılarda");
    expect(EN_AZ_IKI_HARF_METNI).toBe("En az iki harf yazın.");
    expect(KURESEL_TARAMA_METNI).toBe("Küresel veri tabanları taranıyor…");
    expect(SON_KULLANILANLAR_BASLIGI).toBe("Son kullanılanlar");
    expect(DUELLO_A_ETIKETI).toBe("A:");
    expect(DUELLO_B_ETIKETI).toBe("· B:");
    expect(DAHA_PES_OLAN_ETIKETI).toBe("Daha pes olan:");
    expect(BU_SES_ETIKETI).toBe("Bu ses");
    expect(ZIRVESI_ETIKETI).toBe("— zirvesi");
    expect(BOLGESINDE_ETIKETI).toBe("bölgesinde.");
    expect(KALAN_ETIKETI).toBe("Kalan:");
    expect(CEVRESINDE_YASAYANLAR_METNI).toBe("çevresinde yaşayanlar");
    expect(yanitMetni("Karga")).toBe("Yanıt Karga olacaktı.");
    expect(tumuMetni(42)).toBe("Tümü (42)");
    expect(katalogdaYokMetni("aslan")).toBe("“aslan” katalogda yok.");
    expect(videoArsivindeBasligi("fil")).toBe("Video arşivlerinde “fil”");
    expect(adiylaBulunamadiMetni("xyz")).toBe("“xyz” adıyla bir canlı bulunamadı. Latince adını da deneyin.");
  });
});

describe("son görünür metin kalıntıları", () => {
  it("notlar, butonlar, açılış ve uçbirim çıktıları sabittir", () => {
    expect(SES_KAYDI_YOK_NOTU).toBe("Bu canlı için açık lisanslı ses kaydı bulunamadı. Dinleme İstasyonu ile siz kaydedip ölçebilirsiniz.");
    expect(TURKCE_SES_MOTORU_YOK_NOTU).toBe("Bu tarayıcıda Türkçe ses motoru yok. Altyazı Türkçe gösteriliyor; ses için Windows’ta “Türkçe (Türkiye)” konuşma sesi ekleyin ya da Chrome/Edge kullanın.");
    expect(DINLE_METNI).toBe("Dinle");
    expect(HESABINIZ_NOTU).toBe("Notlarınız, favorileriniz ve ölçümleriniz hesabınızla birlikte saklanır; başka cihazdan da giriş yapabilirsiniz.");
    expect(ISTASYON_ACIKLAMA_METNI).toBe("Yanınızdaki canlıyı mikrofonla dinleyin ya da bir ses dosyası açın; frekansını ölçüp defterinize kaydedin.");
    expect(ISTASYON_DOSYA_NOTU).toBe("Dosya yüklenmez, tarayıcınızda çözümlenir. Ultrases kayıtları tarayıcı tarafından 44,1 kHz’e indirildiği için 22 kHz üstü görünmez.");
    expect(KARSILASTIRMA_NOTU).toBe("İki eğri de kendi zirvesine ölçeklenir; şekillerin benzemesi aynı ses düzenine işaret eder. Noktalar zirve frekansını gösterir.");
    expect(VIDEO_HAK_NOTU).toBe("Videolar kendi platformlarının oynatıcısında oynar; hakları yükleyenlerine aittir ve sahibi kaldırırsa oynamaz. Dailymotion ve YouTube reklam gösterebilir.");
    expect(KAYNAK_EKLENMEDI_METNI).toBe("Kaynak eklenmedi.");
    expect(TAHMIN_NOTU).toBe("Uygulama bir hayvan sesi çalar; hangi hayvan olduğunu tahmin edin. Sonra aynı sesi kendi sesinizle taklit edip perdenizi ölçtürün.");
    expect(HAYVAN_PET_NOTU_ILK).toBe("Hayvanınızın sesini mikrofona doğrultun ve");
    expect(BES_SANIYE_DINLEYIN_METNI).toBe("5 saniye dinleyin");
    expect(PET_HAYVAN_NOTU_SON).toBe(". Uygulama perdeyi, süreyi ve darbeleri ölçüp kalıbı yorumlar: mırlama, havlama, miyav, hırlama, ötüş… Yorumlar olasılıksaldır; bakımı, beden dilini ve bağlamı da gözetin.");
    expect(FAVORILER_BASLIGI).toBe("Favoriler");
    expect(ACILIYOR_METNI).toBe("Açılıyor…");
    expect(OTURUM_KAPATILIYOR_METNI).toBe("Oturum kapatılıyor…");
    expect(SES_DURDU_METNI).toBe("Ses durdu.");
    expect(PENCERELER_DIZILDI_METNI).toBe("Açık pencereler dizildi.");
    expect(TON_KULLANIM_METNI).toBe("Kullanım: ton <1 – 1300000>");
    expect(NUMARADA_SONUC_YOK_METNI).toBe("Bu numarada sonuç yok.");
    expect(SONUC_YOK_METNI).toBe("Sonuç yok.");
    expect(ARAMA_YAPILAMADI_METNI).toBe("Arama yapılamadı.");
    expect(ALINAMADI_NOKTALI_METNI).toBe("Alınamadı.");
    expect(dakikaMetni(15)).toBe("15 dk");
  });
});

describe("sesli duyuru metinleri", () => {
  it("os.say duyuruları ve cümle yardımcıları sabittir", () => {
    expect(HARITA_BAGLANTISI_KOPYALANDI_METNI).toBe("Harita bağlantısı kopyalandı.");
    expect(HATIRLATMA_ACILDI_METNI).toBe("Hatırlatma açıldı: her gün günün canlısı için bir bildirim göreceksiniz.");
    expect(TARAYICI_BILDIRIM_YOK_METNI).toBe("Bu tarayıcı bildirim desteklemiyor.");
    expect(BILDIRIM_IZNI_VERILMEDI_METNI).toBe("Bildirim izni verilmedi; hatırlatma açılmadı.");
    expect(DUVAR_KAGIDI_SPEKTRUM_OLDU_METNI).toBe("Duvar kağıdınız bu spektrum oldu.");
    expect(VIDEO_LISTEDEN_CIKARILDI_METNI).toBe("Video listenizden çıkarıldı.");
    expect(SES_ACILAMADI_METNI).toBe("Ses açılamadı. Bağlantınızı kontrol edip yeniden deneyin.");
    expect(SON_DINLEME_YOK_METNI).toBe("Henüz dinlediğiniz bir canlı yok; son dinleme bulunamadı.");
    expect(BUGUNUN_CANLISI_BULUNAMADI_METNI).toBe("Bugünün canlısı bulunamadı.");
    expect(SES_DURDURULDU_METNI).toBe("Ses durduruldu.");
    expect(spektrumDuvarMetni("Karga")).toBe("“Karga” spektrumu duvar kağıdınız oldu.");
    expect(sinifaEklendiMetni("Memeliler")).toBe("“Memeliler” sınıfına eklendi.");
    expect(aciliyorDuyurusu("karga", "Karga")).toBe("“karga” — Karga açılıyor.");
    expect(yenidenCaliniyorDuyurusu("son", "Fil")).toBe("“son” — Fil yeniden çalınıyor.");
    expect(rastgeleSecimDuyurusu("rastgele", "Aslan")).toBe("“rastgele” — Rastgele seçim: Aslan.");
    expect(bugununCanlisiDuyurusu("bugün", "Tilki")).toBe("“bugün” — Bugünün canlısı: Tilki.");
    expect(belgeselAciliyorDuyurusu("belgesel")).toBe("“belgesel” — Belgesel açılıyor.");
    expect(anlasilamadiDuyurusu("xyz")).toBe("“xyz” anlaşılamadı. Bir canlı adı ya da uygulama söyleyin.");
  });
});

describe("prop metinleri", () => {
  it("etiket, seçenek ve yükleniyor metinleri sabittir", () => {
    expect(ARSIV_ISLENMIS_DEGER_ETIKETI).toBe("Arşivde işlenmiş değer");
    expect(KAYITTAN_OTOMATIK_OLCUM_ETIKETI).toBe("Kayıttan otomatik ölçüm");
    expect(KAYIT_OLCUM_NOTU).toBe("Kayıtta uğultudan ayrışan baskın ses. Başka bir canlı karışmış olabilir; yayımlanmış tür değeri değildir.");
    expect(KAYNAK_ETIKETI).toBe("Kaynak");
    expect(MIKROFON_SECENEGI).toBe("Mikrofon");
    expect(SES_DOSYASI_SECENEGI).toBe("Ses dosyası");
    expect(COZUMLENIYOR_METNI).toBe("Çözümleniyor…");
    expect(DAL_YUKLENIYOR_METNI).toBe("Dal yükleniyor…");
    expect(BOLUM_ETIKETI).toBe("Bölüm");
    expect(SESINIZ_KAYDEDILIYOR_METNI).toBe("Sesiniz kaydediliyor…");
    expect(tekKayitOlcuMetni("X", "CC0")).toBe("Tek bir kayıttan otomatik ölçüldü (X, CC0). Başka bir canlı karışmış olabilir; yayımlanmış tür değeri değildir.");
  });
});

describe("günlük dinleme hedefi metinleri", () => {
  it("etiketler ve durum/oran yardımcıları sabittir", () => {
    expect(GUNLUK_HEDEF_ETIKETI).toBe("Günlük dinleme hedefi");
    expect(GUNLUK_HEDEF_ACIKLAMASI).toBe("Her gün kaç canlı sesi dinlemek istediğinizi seçin; ilerlemeniz masaüstündeki kartta görünür. Kapalı seçerseniz kart gizlenir.");
    expect(GUNLUK_HEDEF_ILERLEMESI_ETIKETI).toBe("Günlük hedef ilerlemesi");
    expect(gunlukHedefSecenegi(0)).toBe("Kapalı");
    expect(gunlukHedefSecenegi(5)).toBe("5 dinleme");
    expect(gunlukHedefDurumu(2, 5)).toBe("Bugün 2/5 dinleme");
    expect(gunlukHedefDurumu(5, 5)).toBe("Hedef tamam — bugün 5 dinleme yaptınız.");
    expect(gunlukHedefDurumu(9, 5)).toBe("Hedef tamam — bugün 9 dinleme yaptınız.");
    expect(gunlukHedefOrani(1, 4)).toBe(0.25);
    expect(gunlukHedefOrani(9, 5)).toBe(1);
    expect(gunlukHedefOrani(3, 0)).toBe(0);
  });
});

describe("paylaşım kartı ve kalan ikon metinleri", () => {
  it("kart metinleri ve ikonlu düğme yazıları sabittir", () => {
    expect(PAYLASIM_KARTI_INDIR_METNI).toBe("Paylaşım kartı indir");
    expect(KART_URETILIYOR_METNI).toBe("Kart hazırlanıyor…");
    expect(KART_ZIRVE_ETIKETI).toBe("Zirve frekansı:");
    expect(SITE_KOKU_METNI).toBe("cehennemgibiyim.github.io/TiniOS");
    expect(BELGESELLER_BASLIGI).toBe("Belgeseller");
    expect(DINLET_ETIKETI).toBe("Dinlet:");
    expect(PERDESINDE_SESINIZ_METNI).toBe("perdesinde sesiniz");
    expect(DURDUR_METNI).toBe("Durdur");
    expect(hazirDinleMetni("kedi")).toBe("Hazır kedi dinle");
  });
});
