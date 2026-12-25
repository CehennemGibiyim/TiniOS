import { beforeEach, describe, expect, it, vi } from "vitest";
import { dinlemeKaydet } from "./dinleme";
import { puanYaz } from "./avci";
import { GOREVLER, gorevDurumu, sonrakiGorev, yolSnapshot, type YolSnapshot } from "./yol";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
});

beforeEach(() => store.clear());

const bos = (kismi: Partial<YolSnapshot> = {}): YolSnapshot => ({
  dinlenenCesit: 0, dinlemeToplam: 0, favori: 0, not: 0, olcum: 0, avciDogru: 0, rozet: 0, belgesel: 0, ...kismi,
});

describe("keşif yolu görevleri", () => {
  it("boş görünümde ilk görev sıradaki görevdir", () => {
    expect(sonrakiGorev(bos())?.id).toBe("ilk-dinam");
    const d = gorevDurumu(bos());
    expect(d).toHaveLength(GOREVLER.length);
    expect(d.every((x) => !x.tamam)).toBe(true);
  });

  it("eşikler doğru sırala çalışır", () => {
    expect(sonrakiGorev(bos({ dinlemeToplam: 1 }))?.id).toBe("ilk-favori");
    expect(sonrakiGorev(bos({ dinlemeToplam: 1, favori: 1 }))?.id).toBe("ilk-not");
    expect(sonrakiGorev(bos({ dinlemeToplam: 1, favori: 1, not: 1 }))?.id).toBe("ilk-olcum");
    expect(sonrakiGorev(bos({ dinlemeToplam: 5, dinlenenCesit: 5, favori: 1, not: 1, olcum: 1, belgesel: 1 }))?.id).toBe("avci-ilk");
  });

  it("her şey tamamlanınca sıradaki görev null olur", () => {
    const hepsi = bos({ dinlemeToplam: 20, dinlenenCesit: 15, favori: 1, not: 1, olcum: 1, avciDogru: 1, rozet: 1, belgesel: 5 });
    expect(sonrakiGorev(hepsi)).toBeNull();
    expect(gorevDurumu(hepsi).every((d) => d.tamam)).toBe(true);
  });
});

describe("yolSnapshot", () => {
  it("dinleme sayaçlarından ve avcı puanından görünüm kurar", () => {
    dinlemeKaydet("a");
    dinlemeKaydet("a");
    dinlemeKaydet("b");
    puanYaz({ dogru: 1, yanlis: 0, seri: 1, enIyi: 1 });
    const s = yolSnapshot({ favori: 2, not: 1, olcum: 0 });
    expect(s.dinlenenCesit).toBe(2);
    expect(s.dinlemeToplam).toBe(3);
    expect(s.avciDogru).toBe(1);
    expect(s.rozet).toBeGreaterThanOrEqual(1);
    expect(s.favori).toBe(2);
  });
});
