import { beforeEach, describe, expect, it, vi } from "vitest";
import { yerelHesapYaz } from "./mode";
import { dinlemeKaydet } from "./dinleme";
import { bugunkuDinlemeSayisi, gununBaslangici, haftaninEnCokDinleneni, haftaninEnCokIzleneni, haftalikBildirimMetni, haftalikOzet, olayKaydet, olaySayisi, sonDinlemeSluglari } from "./olay";
import { izlemeKaydet } from "./izleme";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
});

const GUN = 86_400_000;
const SIMDI = 1_800_000_000_000;

beforeEach(() => {
  store.clear();
  yerelHesapYaz({ name: "A", email: "a@ornek.com", guest: false });
});

describe("olay günlüğü ve haftalık özet", () => {
  it("türleri ayrı sayar ve 7 gün sınırını uygular", () => {
    olayKaydet("dinleme", SIMDI - 1);
    olayKaydet("dinleme", SIMDI - 6 * GUN);
    olayKaydet("belgesel", SIMDI - 7 * GUN); // sınır dahil
    olayKaydet("olcum", SIMDI - 7 * GUN - 1); // sınır dışı
    olayKaydet("canli", SIMDI + 1000); // gelecek: özet dışı
    const ozet = haftalikOzet(SIMDI);
    expect(ozet).toEqual({ dinleme: 2, belgesel: 1, olcum: 0, canli: 0, karsilastirma: 0, toplam: 3 });
  });

  it("35 günden eski olayları bir sonraki kayıtta budar", () => {
    store.set(
      "tinios-olaylar:a@ornek.com",
      JSON.stringify([{ ts: SIMDI - 40 * GUN, tur: "dinleme" }]),
    );
    olayKaydet("belgesel", SIMDI);
    const ozet = haftalikOzet(SIMDI, JSON.parse(store.get("tinios-olaylar:a@ornek.com") ?? "[]"));
    expect(ozet.toplam).toBe(1);
    expect(ozet.belgesel).toBe(1);
  });

  it("bozuk kayıt boş özet verir, kaydetme hata fırlatmaz", () => {
    store.set("tinios-olaylar:a@ornek.com", "{ bozuk");
    expect(haftalikOzet(SIMDI).toplam).toBe(0);
    expect(() => olayKaydet("dinleme", SIMDI)).not.toThrow();
    expect(haftalikOzet(SIMDI).dinleme).toBe(1);
  });

  it("hesap kapsamında tutulur", () => {
    olayKaydet("dinleme", SIMDI);
    yerelHesapYaz({ name: "B", email: "b@ornek.com", guest: false });
    expect(haftalikOzet(SIMDI).toplam).toBe(0);
    yerelHesapYaz({ name: "A", email: "a@ornek.com", guest: false });
    expect(haftalikOzet(SIMDI).dinleme).toBe(1);
  });
});

describe("son dinlenenler", () => {
  it("yeniden dinleneni başa alır, tekrarları eler", () => {
    olayKaydet("dinleme", SIMDI - 3000, "a");
    olayKaydet("belgesel", SIMDI - 2000, "film");
    olayKaydet("dinleme", SIMDI - 1000, "b");
    olayKaydet("dinleme", SIMDI, "a");
    expect(sonDinlemeSluglari(undefined, 3)).toEqual(["a", "b"]);
    expect(sonDinlemeSluglari(undefined, 1)).toEqual(["a"]);
  });

  it("dinlemeKaydet olaya slug'ı ile birlikte işler", () => {
    dinlemeKaydet("mavi-balina");
    expect(sonDinlemeSluglari()).toEqual(["mavi-balina"]);
    expect(haftalikOzet(Date.now()).dinleme).toBe(1);
  });

  it("refsiz eski kayıtlar son listesinde görünmez", () => {
    olayKaydet("dinleme", SIMDI);
    expect(sonDinlemeSluglari()).toEqual([]);
  });
});

describe("haftalikBildirimMetni", () => {
  it("dolu özette türleri sayar, boş özette davet eder", () => {
    expect(haftalikBildirimMetni({ dinleme: 3, belgesel: 1, olcum: 0, canli: 2, karsilastirma: 0, toplam: 6 })).toBe("Bu hafta 3 dinleme, 1 belgesel, 2 yeni canlı yaptınız.");
    expect(haftalikBildirimMetni({ dinleme: 0, belgesel: 0, olcum: 0, canli: 0, karsilastirma: 0, toplam: 0 })).toContain("sessizdi");
  });
});

describe("haftaninEnCokDinleneni", () => {
  it("son 7 günün dinleme olaylarından en çok dinleneni bulur", () => {
    olayKaydet("dinleme", SIMDI - 1000, "a");
    olayKaydet("dinleme", SIMDI - 2000, "a");
    olayKaydet("dinleme", SIMDI - 500, "b");
    olayKaydet("dinleme", SIMDI - 8 * GUN, "b");
    olayKaydet("belgesel", SIMDI, "film");
    expect(haftaninEnCokDinleneni(SIMDI)).toEqual({ slug: "a", adet: 2 });
  });

  it("eşitlikte en son dinlenilen kazanır; dinleme yoksa null", () => {
    olayKaydet("dinleme", SIMDI - 2000, "a");
    olayKaydet("dinleme", SIMDI - 1000, "b");
    expect(haftaninEnCokDinleneni(SIMDI)).toEqual({ slug: "b", adet: 1 });
    expect(haftaninEnCokDinleneni(SIMDI, [])).toBeNull();
  });

  it("bildirim metni en çok dinleneni ekler", () => {
    const metin = haftalikBildirimMetni({ dinleme: 3, belgesel: 0, olcum: 0, canli: 0, karsilastirma: 1, toplam: 4 }, "Mavi Balina");
    expect(metin).toBe("Bu hafta 3 dinleme, 1 karşılaştırma yaptınız. En çok dinlediğiniz: Mavi Balina.");
  });
});

describe("olaySayisi", () => {
  it("tür başına toplam olay sayar", () => {
    olayKaydet("karsilastirma", SIMDI);
    olayKaydet("karsilastirma", SIMDI);
    olayKaydet("dinleme", SIMDI, "a");
    expect(olaySayisi("karsilastirma")).toBe(2);
    expect(olaySayisi("olcum")).toBe(0);
  });
});

describe("haftaninEnCokIzleneni", () => {
  it("izlemeKaydet anahtarla kaydeder; en çok açılanı bulur", () => {
    izlemeKaydet("youtube", "film1");
    izlemeKaydet("youtube", "film1");
    izlemeKaydet("archive", "film2");
    expect(haftaninEnCokIzleneni()).toEqual({ anahtar: "youtube:film1", adet: 2 });
    const metin = haftalikBildirimMetni({ dinleme: 1, belgesel: 3, olcum: 0, canli: 0, karsilastirma: 0, toplam: 4 }, undefined, "Derin Denizler");
    expect(metin).toContain("En çok izlediğiniz belgesel: Derin Denizler.");
  });

  it("izleme yoksa null döner", () => {
    expect(haftaninEnCokIzleneni()).toBeNull();
  });
});

describe("bugünkü dinleme sayısı", () => {
  it("yerel gece yarısını verir", () => {
    const simdi = new Date(2026, 5, 15, 14, 30).getTime();
    expect(gununBaslangici(simdi)).toBe(new Date(2026, 5, 15).getTime());
  });

  it("yalnızca bugünün dinleme olaylarını sayar", () => {
    const simdi = new Date(2026, 5, 15, 14, 30).getTime();
    const bas = gununBaslangici(simdi);
    expect(
      bugunkuDinlemeSayisi(simdi, [
        { ts: bas, tur: "dinleme", ref: "a" },
        { ts: bas + 1000, tur: "dinleme", ref: "b" },
        { ts: bas - 1, tur: "dinleme", ref: "a" },
        { ts: bas + 2000, tur: "belgesel", ref: "v" },
        { ts: simdi + 5000, tur: "dinleme", ref: "c" },
        { ts: simdi, tur: "dinleme", ref: "d" },
      ]),
    ).toBe(3);
    expect(bugunkuDinlemeSayisi(simdi, [])).toBe(0);
  });
});
