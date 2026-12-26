import { beforeEach, describe, expect, it, vi } from "vitest";
import { sonUygulamaKaydet, sonUygulamalar } from "./son";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
});

beforeEach(() => store.clear());

describe("son kullanılan uygulamalar", () => {
  it("yeniden açılıyorsa başa taşır, en fazla 6 tutar", () => {
    for (const id of ["a", "b", "c", "b", "d", "e", "f", "g"]) sonUygulamaKaydet(id);
    expect(sonUygulamalar()).toEqual(["g", "f", "e", "d", "b", "c"]);
  });

  it("bozuk kayıt boş liste verir", () => {
    store.set("tinios-son-uygulamalar", "{ bozuk");
    expect(sonUygulamalar()).toEqual([]);
    store.set("tinios-son-uygulamalar", JSON.stringify(["x", 1, null, "x", "y"]));
    expect(sonUygulamalar()).toEqual(["x", "y"]);
  });
});
