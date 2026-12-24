import { describe, expect, it } from "vitest";
import { medyaKaynakSayfasi, sesYedegi, uzakGorsel, yerelYedekGorsel } from "./medya-remote";

describe("uzakGorsel", () => {
  it("Commons sayfasından Special:FilePath adresi kurar", () => {
    const u = uzakGorsel("https://commons.wikimedia.org/wiki/File:178_Male_African_bush_elephant_in_Etosha_National_Park_Photo_by_Giles_Laurent.jpg");
    expect(u).toContain("https://commons.wikimedia.org/wiki/Special:FilePath/178_Male_African_bush_elephant");
    expect(u).toContain("width=800");
  });

  it("Pexels sayfasından CDN adresi kurar", () => {
    const u = uzakGorsel("https://www.pexels.com/photo/portrait-of-a-kangal-shepherd-dog-18503147/");
    expect(u).toContain("https://images.pexels.com/photos/18503147/pexels-photo-18503147.jpeg");
  });

  it("bilinmeyen sayfada null döner", () => {
    expect(uzakGorsel("https://www.inaturalist.org/taxa/41-Grus-grus")).toBeNull();
    expect(uzakGorsel(null)).toBeNull();
    expect(uzakGorsel("bozuk-adres")).toBeNull();
  });
});

describe("yerel yol yedekleri (media.json)", () => {
  it("küçük görsel yolu kaynak sayfasına çözülür", () => {
    expect(yerelYedekGorsel("/canlilar/kopek-k.jpg")).toContain("images.pexels.com/photos/18503147");
    expect(yerelYedekGorsel("/canlilar/afrika-fili.jpg")).toContain("Special:FilePath/178_Male_African_bush_elephant");
    expect(medyaKaynakSayfasi("/canlilar/puhu.jpg")).toContain("commons.wikimedia.org/wiki/File:Bubo_bubo");
  });

  it("kayıt yolu Commons dosyasına çözülür", () => {
    expect(sesYedegi("/ses/kopek.mp3")).toContain("Special:FilePath/Barking_of_a_dog_2.ogg");
    expect(sesYedegi("/ses/kedi.mp3")).toContain("Purring_cat.oga");
    expect(sesYedegi("/ses/boyle-bir-kayit-yok.mp3")).toBeNull();
  });
});
