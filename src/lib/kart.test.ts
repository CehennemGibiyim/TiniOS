import { describe, expect, it } from "vitest";
import { kartCubuklari, kartDosyaAdi, kartSatirlari } from "./kart";

describe("kartCubuklari", () => {
  it("istenen sayıda çubuk ve 0-1 aralığında yükseklik üretir", () => {
    const c = kartCubuklari(1000);
    expect(c).toHaveLength(48);
    expect(Math.max(...c)).toBeLessThanOrEqual(1);
    expect(Math.min(...c)).toBeGreaterThanOrEqual(0);
  });

  it("zirve, logaritmik cetvelde hz konumunun yakınında olur", () => {
    const c = kartCubuklari(1000);
    const pos = (Math.log(1000) - Math.log(7)) / (Math.log(1_300_000) - Math.log(7));
    const zirve = c.indexOf(Math.max(...c));
    expect(Math.abs(zirve / (c.length - 1) - pos)).toBeLessThan(0.06);
  });

  it("bilinmeyen frekansta düz ve alçak çubuklar üretir", () => {
    const c = kartCubuklari(null, 10);
    expect(c).toHaveLength(10);
    expect(Math.max(...c)).toBeLessThan(0.5);
  });
});

describe("kartSatirlari ve kartDosyaAdi", () => {
  it("zirve ve bölge satırlarını kurar", () => {
    expect(kartSatirlari({ ad: "Karga", hz: 921 })).toEqual(["Zirve frekansı: 921 Hz"]);
    expect(kartSatirlari({ ad: "Karga" })).toEqual([]);
    expect(kartSatirlari({ ad: "X", hz: 100, bolgeEtiketi: "Ses bölgesinde." })).toEqual(["Zirve frekansı: 100 Hz", "Ses bölgesinde."]);
  });

  it("güvenli dosya adı üretir", () => {
    expect(kartDosyaAdi("grus-grus")).toBe("tinios-grus-grus-paylasim-karti.png");
    expect(kartDosyaAdi("Turna Kuşu!")).toBe("tinios-turna-kusu-paylasim-karti.png");
    expect(kartDosyaAdi("")).toBe("tinios-canli-paylasim-karti.png");
  });
});
