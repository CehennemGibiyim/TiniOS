import { describe, expect, it } from "vitest";
import { komutAyrıştır } from "./komut";

const canlilar = [
  { slug: "mavi-balina", name: "Mavi Balina", latin: "Balaenoptera musculus" },
  { slug: "atlas-guvesi", name: "Atlas Güvesi", latin: "Attacus atlas" },
  { slug: "agackakan", name: "Ağaçkakan", latin: "Dryocopus martius" },
];

describe("komutAyrıştır", () => {
  it("canlı adını bulur (uyandırma sözü ve fiil ekleriyle)", () => {
    expect(komutAyrıştır("Tini, mavi balinayı aç", canlilar)).toEqual({ tur: "canli", slug: "mavi-balina", ad: "Mavi Balina" });
    expect(komutAyrıştır("Ağaçkakanı dinle", canlilar).tur).toBe("canli");
  });

  it("Latince adla da eşleşir", () => {
    expect(komutAyrıştır("Balaenoptera musculus çal", canlilar)).toMatchObject({ tur: "canli", slug: "mavi-balina" });
  });

  it("uygulama adlarını bulur", () => {
    expect(komutAyrıştır("İstasyonu aç", canlilar)).toEqual({ tur: "uygulama", id: "istasyon", ad: "Dinleme İstasyonu" });
    expect(komutAyrıştır("tınıos yaşam ağacını getir", canlilar)).toMatchObject({ tur: "uygulama", id: "agac" });
  });

  it("uzun eşleşme kazanır: Atlas Güvesi canlısı, Atlas uygulamasından önce gelir", () => {
    expect(komutAyrıştır("Atlas güvesini aç", canlilar)).toMatchObject({ tur: "canli", slug: "atlas-guvesi" });
    expect(komutAyrıştır("Atlası aç", canlilar)).toMatchObject({ tur: "uygulama", id: "atlas" });
  });

  it("belgesel ve durdur komutlarını tanır", () => {
    expect(komutAyrıştır("belgeselleri aç", canlilar)).toEqual({ tur: "belgesel" });
    expect(komutAyrıştır("sesi durdur", canlilar)).toEqual({ tur: "durdur" });
    expect(komutAyrıştır("sus", canlilar)).toEqual({ tur: "durdur" });
  });

  it("son dinleme ve rastgele komutlarını tanır", () => {
    expect(komutAyrıştır("son dinlediğimi çal", canlilar)).toEqual({ tur: "son-dinleme" });
    expect(komutAyrıştır("Tini rastgele bir canlı aç", canlilar)).toEqual({ tur: "rastgele" });
  });

  it("bugünün canlısı komutunu tanır", () => {
    expect(komutAyrıştır("bugünün canlısını aç", canlilar)).toEqual({ tur: "bugunun-canlisi" });
  });

  it("haftalık özet komutunu tanır", () => {
    expect(komutAyrıştır("haftalık özetimi söyle", canlilar)).toEqual({ tur: "haftalik-ozet" });
  });

  it("anlaşılmazsa anlasilmadi döner", () => {
    expect(komutAyrıştır("hava bugün nasıl", canlilar)).toEqual({ tur: "anlasilmadi" });
    expect(komutAyrıştır("", canlilar)).toEqual({ tur: "anlasilmadi" });
  });
});
