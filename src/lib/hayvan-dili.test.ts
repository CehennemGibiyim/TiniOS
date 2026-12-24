import { describe, expect, it } from "vitest";
import { cerceveleriOzetle, ceviriOrani, HEDEFLER, sesiYorumla, taklitPuani, type Cerceve } from "./hayvan-dili";

const kareler = (yap: (i: number) => Partial<Cerceve>, n: number): Cerceve[] =>
  Array.from({ length: n }, (_, i) => ({ t: +(i * 0.1).toFixed(3), hz: null, rms: 0, ...yap(i) }));

describe("cerceveleriOzetle", () => {
  it("havlama kalıbı: üç patlama, sessiz aralıklar", () => {
    const f = kareler((i) => {
      const dongu = i % 8;
      return dongu < 2 ? { hz: 700 + (dongu ? -60 : 40), rms: 0.3 } : { hz: null, rms: 0.01 };
    }, 32);
    const o = cerceveleriOzetle(f);
    expect(o.darbeSayisi).toBe(4);
    expect(o.baskinHz).toBeGreaterThan(600);
    expect(sesiYorumla(o)[0].etiket).toContain("Havlama");
  });

  it("miyav kalıbı: yükselip alçalan perde", () => {
    const f = kareler((i) => {
      const u = i / 14;
      return { hz: Math.round(500 + Math.sin(u * Math.PI) * 280), rms: 0.18 };
    }, 15);
    const o = cerceveleriOzetle(f);
    expect(o.yon).toBe("yaylı");
    expect(sesiYorumla(o).some((y) => y.etiket.includes("Miyavlama"))).toBe(true);
  });

  it("düşük ritmik titreşim mırlama olarak yorumlanır", () => {
    const f = kareler((i) => ({ hz: i % 2 ? 58 : 52, rms: i % 4 < 2 ? 0.22 : 0.03 }), 24);
    const o = cerceveleriOzetle(f);
    expect(o.darbeSayisi).toBeGreaterThanOrEqual(3);
    expect(sesiYorumla(o)[0].etiket).toContain("Mırlama");
  });

  it("ses yoksa dürüstçe ayırt edilemediğini söyler", () => {
    const o = cerceveleriOzetle(kareler(() => ({ hz: null, rms: 0.005 }), 20));
    expect(sesiYorumla(o)[0].etiket).toContain("ayırt edilemedi");
  });
});

describe("ceviriOrani ve taklitPuani", () => {
  const kedi = HEDEFLER.find((h) => h.id === "kedi")!;
  const kus = HEDEFLER.find((h) => h.id === "kus")!;

  it("insan perdesini hedef banda taşır ve sınırlar", () => {
    expect(ceviriOrani(120, kedi)).toBeCloseTo(560 / 120, 2);
    expect(ceviriOrani(20, kus)).toBe(8);
    expect(ceviriOrani(null, kedi)).toBe(1);
  });

  it("taklit puanı oktav hatasında düşer", () => {
    expect(taklitPuani(560, 560)).toBe(100);
    expect(taklitPuani(560, 1120)).toBe(45);
    expect(taklitPuani(560, 2240)).toBe(10);
    expect(taklitPuani(560, null)).toBe(0);
  });
});
