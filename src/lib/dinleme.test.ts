import { beforeEach, describe, expect, it, vi } from "vitest";
import { dinlemeKaydet, dinlemeSayaclari, dinlemeSayisi } from "./dinleme";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
});

beforeEach(() => store.clear());

describe("dinleme sayaçları", () => {
  it("her dinlemeyi artırır ve toplamı döner", () => {
    expect(dinlemeKaydet("mavi-balina")).toBe(1);
    expect(dinlemeKaydet("mavi-balina")).toBe(2);
    expect(dinlemeKaydet("aslan")).toBe(1);
    expect(dinlemeSayisi("mavi-balina")).toBe(2);
    expect(dinlemeSayisi("yok")).toBe(0);
    expect(dinlemeSayaclari()).toEqual({ "mavi-balina": 2, aslan: 1 });
  });

  it("bozuk kayıt boş sayaç sayılır, hata fırlatmaz", () => {
    store.set("tinios-dinleme", "bozuk{");
    expect(dinlemeSayisi("x")).toBe(0);
    store.set("tinios-dinleme", JSON.stringify({ a: "yazi", b: -3, c: 2.7 }));
    expect(dinlemeSayaclari()).toEqual({ c: 2 });
  });
});
