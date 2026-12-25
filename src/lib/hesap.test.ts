import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  yerelAnahtar,
  yerelGiris,
  yerelHesapSil,
  yerelHesapYaz,
  yerelKayitOl,
  yerelKapsam,
  duvarURL,
  ozelDuvarOku,
  ozelDuvarYaz,
  yerelMisafirVerisiniTasi,
  taslakCanliOku,
  taslakCanliYaz,
  yerelSifreDegistir,
  yerelOku,
} from "./mode";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
});

beforeEach(() => store.clear());

const sifre = "cok-gizli-sifre-123";

describe("statik kayıt defteri", () => {
  it("kayıt olan ad, çıkıştan sonra aynı e-postayla girişte aynen döner", async () => {
    const r = await yerelKayitOl("Elif Deniz", "Elif@Ornek.COM", sifre);
    expect(r).toEqual({ ok: true, name: "Elif Deniz" });
    yerelHesapYaz({ name: "Elif Deniz", email: "elif@ornek.com", guest: false });
    yerelHesapSil(); // çıkış: oturum kapanır
    expect(store.has("tinios-hesap")).toBe(false);
    expect(store.has("tinios-hesaplar")).toBe(true); // kayıt defteri kalır
    const g = await yerelGiris("elif@ornek.com", sifre);
    expect(g).toEqual({ ok: true, name: "Elif Deniz" });
  });

  it("yanlış şifre reddedilir, doğru şifre kabul edilir", async () => {
    await yerelKayitOl("Deniz", "d@ornek.com", sifre);
    const wrong = await yerelGiris("d@ornek.com", "yanlis-sifre-999");
    expect(wrong.ok).toBe(false);
    expect((await yerelGiris("d@ornek.com", sifre)).ok).toBe(true);
  });

  it("aynı e-posta ikinci kez kayıt olamaz", async () => {
    await yerelKayitOl("Bir", "x@ornek.com", sifre);
    const ikinci = await yerelKayitOl("İki", "X@ornek.com", sifre);
    expect(ikinci.ok).toBe(false);
  });

  it("kayıtsız e-postayla giriş, kayıt olmaya yönlendirir", async () => {
    const r = await yerelGiris("yok@ornek.com", sifre);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("Kayıt ol");
  });

  it("eski oturum (defter yok) girişle korunarak deftere işlenir", async () => {
    yerelHesapYaz({ name: "Eski Kullanıcı", email: "eski@ornek.com", guest: false });
    const r = await yerelGiris("eski@ornek.com", sifre);
    expect(r).toEqual({ ok: true, name: "Eski Kullanıcı" });
    expect(JSON.parse(store.get("tinios-hesaplar") ?? "{}")).toHaveProperty("eski@ornek.com");
  });

  it("geçersiz e-posta reddedilir", async () => {
    expect((await yerelKayitOl("A", "eposta-degil", sifre)).ok).toBe(false);
  });
});

describe("veri kapsamı", () => {
  it("hesap kapsamı e-postadır; misafir ve oturumsuz misafir sayılır", () => {
    expect(yerelKapsam({ name: "A", email: "A@Ornek.com", guest: false })).toBe("a@ornek.com");
    expect(yerelKapsam({ name: "Misafir", email: "", guest: true })).toBe("misafir");
    expect(yerelKapsam(null)).toBe("misafir");
  });

  it("misafir verisi hesaba taşınır, dolu hedef üstüne yazılmaz", () => {
    store.set("tinios-yerel-notlar:misafir", JSON.stringify([{ id: 1, body: "misafir notu" }]));
    store.set("tinios-yerel-favoriler:a@ornek.com", JSON.stringify([{ ref: "o:aslan" }]));
    store.set("tinios-yerel-favoriler:misafir", JSON.stringify([{ ref: "o:kaplan" }]));
    yerelMisafirVerisiniTasi("a@ornek.com");
    expect(JSON.parse(store.get("tinios-yerel-notlar:a@ornek.com") ?? "[]")[0].body).toBe("misafir notu");
    expect(JSON.parse(store.get("tinios-yerel-favoriler:a@ornek.com") ?? "[]")[0].ref).toBe("o:aslan");
    expect(store.has("tinios-yerel-notlar:misafir")).toBe(false);
    expect(store.has("tinios-yerel-favoriler:misafir")).toBe(false);
  });

  it("eski tekil anahtar, ilk okumada kapsama taşınır", () => {
    yerelHesapYaz({ name: "A", email: "a@ornek.com", guest: false });
    store.set("tinios-yerel-notlar", JSON.stringify([{ id: 7 }]));
    const v = yerelOku(yerelAnahtar("tinios-yerel-notlar"));
    expect(JSON.parse(v ?? "[]")).toHaveLength(1);
    expect(store.has("tinios-yerel-notlar")).toBe(false);
    expect(store.get("tinios-yerel-notlar:a@ornek.com")).toBeTruthy();
  });
});

describe("şifre değiştirme (statik)", () => {
  const yeni = "yeni-cok-gizli-456";
  it("doğru mevcut şifreyle değişir; eski şifre artık geçmez", async () => {
    await yerelKayitOl("Deniz", "d@ornek.com", sifre);
    const r = await yerelSifreDegistir("d@ornek.com", sifre, yeni);
    expect(r.ok).toBe(true);
    expect((await yerelGiris("d@ornek.com", sifre)).ok).toBe(false);
    expect((await yerelGiris("d@ornek.com", yeni)).ok).toBe(true);
  });

  it("yanlış mevcut şifre reddedilir", async () => {
    await yerelKayitOl("Deniz", "d@ornek.com", sifre);
    const r = await yerelSifreDegistir("d@ornek.com", "yanlis-eski-999", yeni);
    expect(r.ok).toBe(false);
    expect((await yerelGiris("d@ornek.com", sifre)).ok).toBe(true);
  });

  it("kısa yeni şifre reddedilir", async () => {
    await yerelKayitOl("Deniz", "d@ornek.com", sifre);
    expect((await yerelSifreDegistir("d@ornek.com", sifre, "kisa")).ok).toBe(false);
  });
});

describe("istasyon taslaği", () => {
  it("yazılan taslak okunur ve tüketilir (ikinci okuma boş)", () => {
    taslakCanliYaz({ min: 100, peak: 440, max: 900, label: "bahçedeki serçe" });
    expect(taslakCanliOku()).toEqual({ min: 100, peak: 440, max: 900, label: "bahçedeki serçe" });
    expect(taslakCanliOku()).toBeNull();
  });

  it("bozuk taslak null döner ve yine de tüketilir", () => {
    store.set("tinios-taslak-canli", JSON.stringify({ min: "x", peak: -1 }));
    expect(taslakCanliOku()).toBeNull();
    expect(store.has("tinios-taslak-canli")).toBe(false);
  });
});

describe("özel duvar kağıdı", () => {
  it("yazılan veri okunur ve duvarURL onu kullanır", () => {
    expect(ozelDuvarYaz("data:image/jpeg;base64,abcd")).toBe(true);
    expect(ozelDuvarOku()).toBe("data:image/jpeg;base64,abcd");
    expect(duvarURL("ozel")).toContain("data:image/jpeg;base64,abcd");
  });

  it("veri yoksa hazır duvarlara düşer; bozuk veri sayılmaz", () => {
    expect(duvarURL("orman")).toContain("/duvar/orman.jpg");
    store.set("tinios-ayar-duvar", "data:text/html,zararli");
    expect(ozelDuvarOku()).toBeNull();
    expect(duvarURL("ozel")).toContain("/duvar/orman.jpg");
  });
});
