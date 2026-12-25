import { beforeEach, describe, expect, it, vi } from "vitest";
import { acilanRozetler, duelloUret, puanGuncelle, puanOku, puanYaz, SIFIR_PUAN, soruUret } from "./avci";
import type { Organism } from "./types";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
});

beforeEach(() => store.clear());

const canli = (id: number, peak: number, kayit = true): Organism =>
  ({
    id, name: `Canlı ${id}`, latin: `Species ${id}`, peak,
    thumb: "https://ornek/t.jpg", image: null,
    recording: kayit ? { url: `/ses/c${id}.mp3` } : null,
  }) as unknown as Organism;

// Deterministik rastgelelik için tohumlu üreteç
const rngTohum = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
};

describe("soruUret", () => {
  const liste = [canli(1, 15), canli(2, 440), canli(3, 3000), canli(4, 45000), canli(5, 900), canli(6, 120, false)];

  it("4 farklı seçenek ve doğru cevabı karıştırarak verir", () => {
    const s = soruUret(liste, rngTohum(42));
    expect(s).not.toBeNull();
    expect(s!.siklar).toHaveLength(4);
    expect(new Set(s!.siklar.map((o) => o.id)).size).toBe(4);
    expect(s!.siklar.some((o) => o.id === s!.dogru.id)).toBe(true);
    // kayıtsız canlı havuzda olmamalı
    expect(s!.siklar.some((o) => o.id === 6)).toBe(false);
  });

  it("bandı zirve frekansından türetir", () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = soruUret(liste, rngTohum(seed));
      const beklenen = s!.dogru.peak < 20 ? "infra" : s!.dogru.peak <= 20000 ? "ses" : "ultra";
      expect(s!.bant).toBe(beklenen);
    }
  });

  it("yeterli kayıtlı canlı yoksa null döner", () => {
    expect(soruUret([canli(1, 100), canli(2, 200)], rngTohum(1))).toBeNull();
    expect(soruUret([], rngTohum(1))).toBeNull();
  });
});

describe("puan", () => {
  it("seri ve en iyi seriyi işler", () => {
    let p = { ...SIFIR_PUAN };
    p = puanGuncelle(p, true);
    p = puanGuncelle(p, true);
    p = puanGuncelle(p, false);
    expect(p).toEqual({ dogru: 2, yanlis: 1, seri: 0, enIyi: 2 });
    p = puanGuncelle(p, true);
    expect(p.enIyi).toBe(2);
  });

  it("bozuk kayıt sıfır puan sayılır; yazılan puan okunur", () => {
    store.set("tinios-avci-puan", "bozuk{");
    expect(puanOku()).toEqual(SIFIR_PUAN);
    puanYaz({ dogru: 3, yanlis: 1, seri: 2, enIyi: 5 });
    expect(puanOku()).toEqual({ dogru: 3, yanlis: 1, seri: 2, enIyi: 5 });
  });
});

describe("duelloUret", () => {
  it("iki farklı canlı ve doğru daha pes olanı döner", () => {
    const liste = [canli(1, 100), canli(2, 1000), canli(3, 30), canli(4, 20000)];
    const d = duelloUret(liste, rngTohum(7));
    expect(d).not.toBeNull();
    expect(d!.a.id).not.toBe(d!.b.id);
    const pes = d!.a.peak < d!.b.peak ? d!.a : d!.b;
    expect(d!.dahaPesId).toBe(pes.id);
    expect(Math.max(d!.a.peak, d!.b.peak) / Math.min(d!.a.peak, d!.b.peak)).toBeGreaterThanOrEqual(1.25);
  });

  it("zirveler birbirine yakınsa soru üretmez", () => {
    const liste = [canli(1, 100), canli(2, 105), canli(3, 110)];
    expect(duelloUret(liste, rngTohum(3))).toBeNull();
  });

  it("havuz küçükse null döner", () => {
    expect(duelloUret([canli(1, 100)], rngTohum(1))).toBeNull();
  });
});

describe("rozetler", () => {
  it("sıfır puanda rozet yok", () => {
    expect(acilanRozetler(SIFIR_PUAN)).toEqual([]);
  });

  it("eşikler doğru rozetleri açar", () => {
    const ids = (p: typeof SIFIR_PUAN) => acilanRozetler(p).map((r) => r.id);
    expect(ids({ dogru: 1, yanlis: 0, seri: 1, enIyi: 1 })).toEqual(["ilk-dogru"]);
    expect(ids({ dogru: 5, yanlis: 0, seri: 5, enIyi: 5 })).toContain("temiz-5");
    expect(ids({ dogru: 5, yanlis: 0, seri: 5, enIyi: 5 })).toContain("seri-5");
    expect(ids({ dogru: 25, yanlis: 3, seri: 0, enIyi: 3 })).toContain("dogru-25");
    // tek yanlış temiz seriyi bozar
    expect(ids({ dogru: 6, yanlis: 1, seri: 2, enIyi: 4 })).not.toContain("temiz-5");
  });
});
