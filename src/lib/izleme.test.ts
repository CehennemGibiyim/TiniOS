import { beforeEach, describe, expect, it, vi } from "vitest";
import { yerelHesapYaz } from "./mode";
import { ilerlemeKaydet, ilerlemeOku, izlemeCesitSayisi, izlemeKaydet, izlemeListesi, izlendiMi } from "./izleme";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
});

beforeEach(() => {
  store.clear();
  yerelHesapYaz({ name: "A", email: "a@ornek.com", guest: false });
});

describe("belgesel izleme kaydı", () => {
  it("açılan videoyu işaretler, aynısını ikinci kez eklemez", () => {
    izlemeKaydet("youtube", "abc123");
    izlemeKaydet("youtube", "abc123");
    izlemeKaydet("archive", "film1");
    expect(izlendiMi("youtube", "abc123")).toBe(true);
    expect(izlendiMi("youtube", "yok")).toBe(false);
    expect(izlemeCesitSayisi()).toBe(2);
  });

  it("yeniden açılan videoyu listenin sonuna taşır (son izlenenler sırası)", () => {
    izlemeKaydet("youtube", "a");
    izlemeKaydet("youtube", "b");
    izlemeKaydet("youtube", "a");
    expect(izlemeListesi()).toEqual(["youtube:b", "youtube:a"]);
  });

  it("hesap kapsamında tutulur: başka hesap boş liste görür", () => {
    izlemeKaydet("youtube", "abc123");
    yerelHesapYaz({ name: "B", email: "b@ornek.com", guest: false });
    expect(izlendiMi("youtube", "abc123")).toBe(false);
    expect(izlemeCesitSayisi()).toBe(0);
    yerelHesapYaz({ name: "A", email: "a@ornek.com", guest: false });
    expect(izlendiMi("youtube", "abc123")).toBe(true);
  });
});

describe("video ilerlemesi", () => {
  it("konumu ve yüzdeyi saklar; aynı video güncellenir", () => {
    ilerlemeKaydet("archive", "film1", 30, 100);
    expect(ilerlemeOku("archive", "film1")).toEqual({ sn: 30, sure: 100, yuzde: 0.3 });
    ilerlemeKaydet("archive", "film1", 60, 100);
    expect(ilerlemeOku("archive", "film1")?.sn).toBe(60);
  });

  it("başlangıç ve bitiş yakınında kaydı silinir", () => {
    ilerlemeKaydet("archive", "film1", 3, 100);
    expect(ilerlemeOku("archive", "film1")).toBeNull();
    ilerlemeKaydet("archive", "film1", 50, 100);
    ilerlemeKaydet("archive", "film1", 97, 100);
    expect(ilerlemeOku("archive", "film1")).toBeNull();
  });

  it("bozuk değerler kayda girmez; başka hesap ilerlemeyi görmez", () => {
    ilerlemeKaydet("archive", "film1", Number.NaN, 100);
    ilerlemeKaydet("archive", "film2", 50, 0);
    expect(ilerlemeOku("archive", "film1")).toBeNull();
    expect(ilerlemeOku("archive", "film2")).toBeNull();
    ilerlemeKaydet("archive", "film1", 40, 100);
    yerelHesapYaz({ name: "B", email: "b@ornek.com", guest: false });
    expect(ilerlemeOku("archive", "film1")).toBeNull();
  });
});
