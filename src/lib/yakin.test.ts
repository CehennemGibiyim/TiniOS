import { describe, expect, it } from "vitest";
import { yakinCanlilar } from "./yakin";

const liste = [
  { slug: "balina", peak: 15 },
  { slug: "fil", peak: 9 },
  { slug: "serce", peak: 4000 },
  { slug: "yarasa", peak: 60000 },
  { slug: "kedi", peak: 3000 },
];

describe("yakinCanlilar", () => {
  it("logaritmik uzaklıkla en yakınları sıralar", () => {
    const r = yakinCanlilar({ slug: "serce", peak: 4000 }, liste, 2);
    expect(r.map((o) => o.slug)).toEqual(["kedi", "yarasa"]);
  });

  it("hedef canlıyı dışarıda bırakır", () => {
    const r = yakinCanlilar({ slug: "balina", peak: 15 }, liste, 5);
    expect(r.some((o) => o.slug === "balina")).toBe(false);
    expect(r[0].slug).toBe("fil");
  });

  it("geçersiz zirvede boş döner, adedi sınırlar", () => {
    expect(yakinCanlilar({ peak: 0 }, liste)).toEqual([]);
    expect(yakinCanlilar({ peak: Number.NaN }, liste)).toEqual([]);
    expect(yakinCanlilar({ peak: 100 }, liste, 0)).toEqual([]);
    expect(yakinCanlilar({ peak: 100 }, liste, 2)).toHaveLength(2);
  });
});
