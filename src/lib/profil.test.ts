import { describe, expect, it } from "vitest";
import { dinlemeProfili } from "./profil";

const canlilar = [
  { slug: "balina", peak: 15 },
  { slug: "serce", peak: 4000 },
  { slug: "yarasa", peak: 60000 },
  { slug: "fil", peak: 9 },
];

describe("dinlemeProfili", () => {
  it("bölge dağılımı, toplam ve çeşit sayısını hesaplar", () => {
    const p = dinlemeProfili({ balina: 3, serce: 2, yarasa: 5, fil: 1 }, canlilar);
    expect(p.toplam).toBe(11);
    expect(p.cesit).toBe(4);
    expect(p.bolgeler).toEqual({ infra: 4, ses: 2, ultra: 5 });
    expect(p.baskin).toBe("ultra");
    expect(p.enCok).toEqual({ slug: "yarasa", adet: 5 });
  });

  it("bilinmeyen slug ve bozuk değerleri atlar", () => {
    const p = dinlemeProfili({ yok: 9, serce: 2, balina: -3, fil: Number.NaN }, canlilar);
    expect(p.toplam).toBe(2);
    expect(p.cesit).toBe(1);
    expect(p.bolgeler.ses).toBe(2);
  });

  it("dinleme yoksa boş profil döner", () => {
    const p = dinlemeProfili({}, canlilar);
    expect(p.toplam).toBe(0);
    expect(p.baskin).toBeNull();
    expect(p.enCok).toBeNull();
  });

  it("kesirli sayaçları taban değerine indirir", () => {
    const p = dinlemeProfili({ serce: 2.9 }, canlilar);
    expect(p.toplam).toBe(2);
    expect(p.enCok?.adet).toBe(2);
  });
});
