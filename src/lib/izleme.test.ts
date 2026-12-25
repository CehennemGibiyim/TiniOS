import { beforeEach, describe, expect, it, vi } from "vitest";
import { yerelHesapYaz } from "./mode";
import { izlemeCesitSayisi, izlemeKaydet, izlendiMi } from "./izleme";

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

  it("hesap kapsamında tutulur: başka hesap boş liste görür", () => {
    izlemeKaydet("youtube", "abc123");
    yerelHesapYaz({ name: "B", email: "b@ornek.com", guest: false });
    expect(izlendiMi("youtube", "abc123")).toBe(false);
    expect(izlemeCesitSayisi()).toBe(0);
    yerelHesapYaz({ name: "A", email: "a@ornek.com", guest: false });
    expect(izlendiMi("youtube", "abc123")).toBe(true);
  });
});
