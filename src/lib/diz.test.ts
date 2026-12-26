import { describe, expect, it } from "vitest";
import { pencereDizilim } from "./diz";

const sayi = (px: string) => parseInt(px, 10);

describe("pencereDizilim", () => {
  it("pencere yoksa boş, tek pencere tüm alanı kaplar", () => {
    expect(pencereDizilim([], 1200, 800)).toEqual({});
    expect(pencereDizilim(["a"], 1200, 800)).toEqual({ a: { x: "8px", y: "8px", w: "1184px", h: "784px" } });
  });

  it("iki pencere yatayda yan yana dizilir", () => {
    const d = pencereDizilim(["a", "b"], 1200, 800);
    expect(d.a.x).toBe("8px");
    expect(sayi(d.a.w)).toBe(588);
    expect(sayi(d.b.x)).toBe(8 + 588 + 8);
    expect(d.b.y).toBe(d.a.y);
  });

  it("dört pencere 2×2 ızgara olur, hepsi alan içinde kalır", () => {
    const d = pencereDizilim(["a", "b", "c", "d"], 1200, 800);
    const xs = new Set(Object.values(d).map((r) => r.x));
    const ys = new Set(Object.values(d).map((r) => r.y));
    expect(xs.size).toBe(2);
    expect(ys.size).toBe(2);
    for (const r of Object.values(d)) {
      expect(sayi(r.x) + sayi(r.w)).toBeLessThanOrEqual(1200 - 8);
      expect(sayi(r.y) + sayi(r.h)).toBeLessThanOrEqual(800 - 8);
    }
  });

  it("son satır kalan pencerelerle tam genişliği böler", () => {
    const d = pencereDizilim(["a", "b", "c"], 1200, 800);
    // 2 sütun: üçüncü pencere alt satırda tek başına tüm genişlikte
    expect(d.c.x).toBe("8px");
    expect(sayi(d.c.w)).toBe(1184);
  });

  it("geçersiz boyutta boş döner", () => {
    expect(pencereDizilim(["a"], 0, 800)).toEqual({});
    expect(pencereDizilim(["a"], 1200, -5)).toEqual({});
  });
});
