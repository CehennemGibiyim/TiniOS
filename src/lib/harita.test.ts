import { describe, expect, it } from "vitest";
import { F_MAX, F_MIN, toPos } from "./freq";
import { haritaKonumlari } from "./harita";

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
