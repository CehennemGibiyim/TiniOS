import { beforeEach, describe, expect, it, vi } from "vitest";
import { dinlemeKaydet } from "./dinleme";
import { puanYaz } from "./avci";
import { olayKaydet } from "./olay";
import { yerelAnahtar, yerelHesapYaz } from "./mode";
import { GOREVLER, gorevDurumu, sonrakiGorev, yolSnapshot, type YolSnapshot } from "./yol";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
});

beforeEach(() => store.clear());

const bos = (kismi: Partial<YolSnapshot> = {}): YolSnapshot => ({
  dinlenenCesit: 0, dinlemeToplam: 0, favori: 0, not: 0, olcum: 0, avciDogru: 0, rozet: 0, belgesel: 0, atlas: 0, karsilastirma: 0, bolgeCesit: 0, ...kismi,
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
    expect(sonrakiGorev(bos({ dinlemeToplam: 1, favori: 1, not: 1, olcum: 1 }))?.id).toBe("ilk-atlas");
    expect(sonrakiGorev(bos({ dinlemeToplam: 5, dinlenenCesit: 5, favori: 1, not: 1, olcum: 1, atlas: 1, karsilastirma: 1, belgesel: 1 }))?.id).toBe("uc-bolge");
    expect(sonrakiGorev(bos({ dinlemeToplam: 5, dinlenenCesit: 5, favori: 1, not: 1, olcum: 1, atlas: 1, karsilastirma: 1, bolgeCesit: 3, belgesel: 1 }))?.id).toBe("avci-ilk");
  });

  it("her şey tamamlanınca sıradaki görev null olur", () => {
    const hepsi = bos({ dinlemeToplam: 20, dinlenenCesit: 15, favori: 1, not: 1, olcum: 1, avciDogru: 1, rozet: 1, belgesel: 5, atlas: 1, karsilastirma: 1, bolgeCesit: 3 });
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

  it("karşılaştırma olaylarını sayar", () => {
    olayKaydet("karsilastirma");
    expect(yolSnapshot({ favori: 0, not: 0, olcum: 0 }).karsilastirma).toBe(1);
  });
});

describe("yolSnapshot: atlas ve bölgeler", () => {
  it("hesap kapsamlı atlas ölçümlerini sayar", () => {
    yerelHesapYaz({ name: "A", email: "a@ornek.com", guest: false });
    store.set(yerelAnahtar("tinios-atlas-olcumler"), JSON.stringify([{ taxonId: 1 }, { taxonId: 2 }]));
    expect(yolSnapshot({ favori: 0, not: 0, olcum: 0 }).atlas).toBe(2);
    yerelHesapYaz({ name: "B", email: "b@ornek.com", guest: false });
    expect(yolSnapshot({ favori: 0, not: 0, olcum: 0 }).atlas).toBe(0);
  });

  it("dinlenen bölge çeşitliliğini canlı zirvelerinden türetir", () => {
    dinlemeKaydet("pes");
    dinlemeKaydet("orta");
    const canlilar = [
      { slug: "pes", peak: 10 },
      { slug: "orta", peak: 1000 },
      { slug: "tiz", peak: 50000 },
    ];
    expect(yolSnapshot({ favori: 0, not: 0, olcum: 0, canlilar }).bolgeCesit).toBe(2);
    dinlemeKaydet("tiz");
    expect(yolSnapshot({ favori: 0, not: 0, olcum: 0, canlilar }).bolgeCesit).toBe(3);
    // Liste verilmezse bölge çeşitliliği sıfır sayılır (dinleme sayımı yine çalışır)
    expect(yolSnapshot({ favori: 0, not: 0, olcum: 0 }).bolgeCesit).toBe(0);
  });
});
