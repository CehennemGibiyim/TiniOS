import { beforeEach, describe, expect, it, vi } from "vitest";
import { puanGuncelle, puanOku, puanYaz, SIFIR_PUAN, soruUret } from "./avci";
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
