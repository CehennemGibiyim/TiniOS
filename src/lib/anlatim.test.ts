import { describe, expect, it } from "vitest";
import { canliAnlatimi, dunyaAnlatimi } from "./anlatim";
import type { Organism } from "./types";

const canli = (kismi: Partial<Organism>): Organism =>
  ({
    slug: "test", name: "Deniz Atı", latin: "Hippocampus", group: "Balık", habitat: "Sığ deniz çayırları",
    min: 100, peak: 440, max: 900, band: false, origin: "", purpose: "", humanLevel: 0,
    humanPath: "yok", humanTitle: "", humanText: "", affected: [], sources: [],
    ...kismi,
  }) as unknown as Organism;

describe("canliAnlatimi", () => {
  it("ad, latince, grup, yaşam alanı ve zirveyi cümleler hâlinde dizer", () => {
    const m = canliAnlatimi(canli({}));
    expect(m).toContain("Deniz Atı");
    expect(m).toContain("Hippocampus");
    expect(m).toContain("Balık grubundandır");
    expect(m).toContain("440 Hz");
    expect(m).toContain("duyulabilir");
  });

  it("bant türünde aralık söyler, tek değerde zirve söyler", () => {
    expect(canliAnlatimi(canli({ band: true }))).toContain("100 Hz ile 900 Hz arasında");
    expect(canliAnlatimi(canli({ band: false }))).toContain("Zirve frekansı şudur: 440 Hz");
  });

  it("insan faydası yalnızca kanıt düzeyi varsa eklenir", () => {
    expect(canliAnlatimi(canli({}))).not.toContain("İnsan için");
    const m = canliAnlatimi(canli({ humanLevel: 2, humanText: "Cilt için kullanılır." }));
    expect(m).toContain("Cilt için kullanılır.");
  });
});

describe("dunyaAnlatimi", () => {
  it("bilgi olmayan alanları atlar", () => {
    const m = dunyaAnlatimi({ ad: "Turna", latin: "Grus grus", hz: null });
    expect(m).toContain("Turna");
    expect(m).not.toContain("undefined");
    expect(m).not.toContain("null");
  });

  it("atlas zirvesi ve bölge bilgisini ekler", () => {
    const m = dunyaAnlatimi({ ad: "Turna", latin: "Grus grus", hz: 921, durum: "Asgari endişe", gozlem: 1234 });
    expect(m).toContain("921 Hz");
    expect(m).toContain("duyulabilir");
    expect(m).toContain("Asgari endişe");
  });
});
