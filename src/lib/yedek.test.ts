import { beforeEach, describe, expect, it, vi } from "vitest";
import { yerelHesapYaz } from "./mode";
import { yedekTopla, yedekYukle } from "./yedek";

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

describe("yedekTopla", () => {
  it("oturum kapsamındaki verileri toplar, hesap defterini ve şifre özetlerini içermez", () => {
    store.set("tinios-yerel-notlar:a@ornek.com", JSON.stringify([{ id: 1, body: "not" }]));
    store.set("tinios-hesaplar", JSON.stringify({ "a@ornek.com": { name: "A", salt: "tuz", hash: "cok-gizli-ozet" } }));
    const y = yedekTopla();
    expect(y.uygulama).toBe("tinios");
    expect(y.kapsam).toBe("a@ornek.com");
    expect(JSON.stringify(y)).not.toContain("cok-gizli-ozet");
    expect(JSON.stringify(y)).not.toContain("tinios-hesaplar");
    expect((y.veriler["tinios-yerel-notlar"] as { body: string }[])[0].body).toBe("not");
  });

  it("başka kapsamın verisini toplamaz", () => {
    store.set("tinios-yerel-notlar:b@ornek.com", JSON.stringify([{ id: 2, body: "b notu" }]));
    const y = yedekTopla();
    expect(y.veriler["tinios-yerel-notlar"]).toBeUndefined();
  });
});

describe("yedekYukle", () => {
  it("yedeği geçerli oturumun kapsamına yazar", () => {
    const yedek = {
      uygulama: "tinios",
      surum: 1,
      disariAktarildi: "2026-01-01T00:00:00.000Z",
      kapsam: "baska@ornek.com",
      veriler: { "tinios-yerel-notlar": [{ id: 9, body: "taşınan" }], "tinios-ayar": { wallpaper: "okyanus" } },
    };
    const r = yedekYukle(yedek);
    expect(r.ok).toBe(true);
    expect(JSON.parse(store.get("tinios-yerel-notlar:a@ornek.com") ?? "[]")[0].body).toBe("taşınan");
    expect(JSON.parse(store.get("tinios-ayar") ?? "{}").wallpaper).toBe("okyanus");
  });

  it("bozuk yedekte hiçbir şey yazmaz", () => {
    store.set("tinios-yerel-notlar:a@ornek.com", JSON.stringify([{ id: 1, body: "eski" }]));
    expect(yedekYukle({ uygulama: "baska-uygulama", veriler: {} }).ok).toBe(false);
    expect(yedekYukle({ uygulama: "tinios", veriler: { "tinios-yerel-notlar": { degil: "liste" } } }).ok).toBe(false);
    expect(JSON.parse(store.get("tinios-yerel-notlar:a@ornek.com") ?? "[]")[0].body).toBe("eski");
  });

  it("bilinmeyen anahtarları görmezden gelir", () => {
    const r = yedekYukle({ uygulama: "tinios", veriler: { "tinios-hesaplar": { x: 1 }, "tinios-yerel-favoriler": [] } });
    expect(r.ok).toBe(true);
    expect(store.has("tinios-hesaplar")).toBe(false);
  });
});
