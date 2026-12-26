import { describe, expect, it } from "vitest";
import { cubukYukseklikleri, spektrumNoktalari } from "./cizim";

describe("spektrumNoktalari", () => {
  it("zirveye göre normalize eder ve zirve noktasını raporlar", () => {
    const c = spektrumNoktalari([0, 0.25, 1, 0.5], 90, 100);
    expect(c.noktalar).toBe("0.0,100.0 30.0,75.0 60.0,0.0 90.0,50.0");
    expect(c.zirveX).toBe(60);
  });

  it("ölçekten bağımsız aynı şekli üretir (karşılaştırma için)", () => {
    const a = spektrumNoktalari([1, 2, 4], 100, 50);
    const b = spektrumNoktalari([0.1, 0.2, 0.4], 100, 50);
    expect(a.noktalar).toBe(b.noktalar);
  });

  it("bozuk ve boş veride boş döner", () => {
    expect(spektrumNoktalari([], 100, 50).noktalar).toBe("");
    expect(spektrumNoktalari([0, Number.NaN, -3], 100, 50).noktalar).toBe("");
    expect(spektrumNoktalari([1, 2], 0, 50).noktalar).toBe("");
  });

  it("tek değerde tek nokta üretir", () => {
    expect(spektrumNoktalari([5], 100, 50)).toEqual({ noktalar: "0.0,0.0", zirveX: 0 });
  });
});

describe("cubukYukseklikleri", () => {
  it("zirveyi maksimuma ölçekler, bozuk değerleri sıfırlar", () => {
    expect(cubukYukseklikleri([0, 0.25, 1, Number.NaN, -2], 200)).toEqual([0, 50, 200, 0, 0]);
    expect(cubukYukseklikleri([], 200)).toEqual([]);
    expect(cubukYukseklikleri([1, 2], 0)).toEqual([0, 0]);
  });
});
