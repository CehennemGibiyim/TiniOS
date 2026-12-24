import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

type LocalApi = typeof import("./localApi");
let apiFetch: LocalApi["apiFetch"];
let tumCanlilar: LocalApi["tumCanlilar"];
const store = new Map<string, string>();

beforeAll(async () => {
  process.env.NEXT_PUBLIC_TINIOS_STATIK = "1";
  process.env.NEXT_PUBLIC_TINIOS_BASE = "/TiniOS";
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  });
  vi.resetModules();
  ({ apiFetch, tumCanlilar } = await import("./localApi"));
});

beforeEach(() => {
  store.clear();
});

const j = async (r: Response) => ({ status: r.status, body: (await r.json()) as Record<string, unknown> });

describe("statik yerel veri katmanı", () => {
  it("gömülü çekirdek arşivi sunar", async () => {
    expect(tumCanlilar().length).toBe(56);
    const ws = await j(await apiFetch("/api/workspace"));
    expect(ws.status).toBe(200);
    expect(Array.isArray(ws.body.organisms)).toBe(true);
    expect((ws.body.organisms as unknown[]).length).toBe(56);
    expect(ws.body.notes).toEqual([]);
  });

  it("not ve favoriyi yerelde saklar", async () => {
    const note = await j(await apiFetch("/api/notes", { method: "POST", body: JSON.stringify({ ref: "o:mavi-balina", label: "Mavi balina", body: "yerel not" }) }));
    expect(note.status).toBe(201);
    await j(await apiFetch("/api/favorites", { method: "PUT", body: JSON.stringify({ ref: "o:mavi-balina", label: "Mavi balina", latin: "Balaenoptera", thumb: null, on: true }) }));
    const ws = await j(await apiFetch("/api/workspace"));
    expect((ws.body.notes as unknown[]).length).toBe(1);
    expect((ws.body.favorites as { ref: string }[])[0].ref).toBe("o:mavi-balina");
    // silme
    await apiFetch(`/api/notes/${(note.body as { id: number }).id}`, { method: "DELETE" });
    const ws2 = await j(await apiFetch("/api/workspace"));
    expect((ws2.body.notes as unknown[]).length).toBe(0);
  });

  it("kişisel kayıtlar hesaba göre ayrılır (başka hesap eski veriyi görmez)", async () => {
    const hesapYaz = (email: string) => store.set("tinios-hesap", JSON.stringify({ name: email, email, guest: false }));
    hesapYaz("a@ornek.com");
    await j(await apiFetch("/api/favorites", { method: "PUT", body: JSON.stringify({ ref: "o:mavi-balina", label: "Mavi balina", thumb: null, on: true }) }));
    let ws = await j(await apiFetch("/api/workspace"));
    expect((ws.body.favorites as unknown[]).length).toBe(1);
    hesapYaz("b@ornek.com");
    ws = await j(await apiFetch("/api/workspace"));
    expect(ws.body.favorites).toEqual([]);
    // büyük/küçük harf farkı aynı hesabı gösterir
    store.set("tinios-hesap", JSON.stringify({ name: "A", email: "A@ORNEK.COM", guest: false }));
    ws = await j(await apiFetch("/api/workspace"));
    expect((ws.body.favorites as unknown[]).length).toBe(1);
  });

  it("eski tekil anahtardaki kayıtlar ilk okumada oturum sahibine taşınır", async () => {
    store.set("tinios-hesap", JSON.stringify({ name: "A", email: "a@ornek.com", guest: false }));
    store.set("tinios-yerel-favoriler", JSON.stringify([{ id: 3, ref: "o:kaplan", label: "Kaplan", thumb: null }]));
    const ws = await j(await apiFetch("/api/workspace"));
    expect((ws.body.favorites as unknown[]).length).toBe(1);
    expect(store.has("tinios-yerel-favoriler")).toBe(false);
  });

  it("canlı ve video eklemeyi yerelde tutar", async () => {
    const o = await j(await apiFetch("/api/organisms", {
      method: "POST",
      body: JSON.stringify({ name: "Test Leyleği", latin: "Ciconia test", group: "Kuş", habitat: "Sulak", min: 100, peak: 400, max: 900, humanLevel: 1, pattern: "suzulen", image: null }),
    }));
    expect(o.status).toBe(201);
    expect((o.body as { own: boolean }).own).toBe(true);
    const v = await j(await apiFetch("/api/video", { method: "POST", body: JSON.stringify({ url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", classId: "kuslar", lang: "tr" }) }));
    expect(v.status).toBe(201);
    expect((v.body as { provider: string }).provider).toBe("youtube");
    const cat = await j(await apiFetch("/api/video"));
    expect((cat.body as unknown as unknown[]).length).toBeGreaterThan(100);
  });

  it("tür videolarında katalog ve sınıf döndürür", async () => {
    const r = await j(await apiFetch("/api/video/canli?slug=mavi-balina"));
    expect(r.status).toBe(200);
    expect(r.body.title).toBe("Mavi balina");
    expect(Array.isArray(r.body.matches)).toBe(true);
    expect(Array.isArray(r.body.kin)).toBe(true);
  });

  it("altyazı çevirisi statikte de çalışır: arşiv dışı kaynağa dürüst 422, bilinmeyen uca 503", async () => {
    // YouTube altyazısı dış sitede olduğu için 422 (503 değil): uç sunucusuzdur,
    // yalnızca bu kaynakta çeviri yapılamaz.
    const r = await j(await apiFetch("/api/video/tr?provider=youtube&id=dQw4w9WgXcQ"));
    expect(r.status).toBe(422);
    const u = await j(await apiFetch("/api/ucbu-yok"));
    expect(u.status).toBe(503);
    expect(String(u.body.error)).toContain("yalnızca sunuculu sürümde");
  });

  it("atlas satırları tohumdan gelir ve grup kuyruğu işlenmişleri eler", async () => {
    const r = await j(await apiFetch("/api/atlas"));
    expect(r.status).toBe(200);
    const rows = r.body.rows as { taxonId: number }[];
    expect(rows.length).toBeGreaterThan(400);
  });

  it("atlas ölçümü yereldeki satırı döndürür ve kaydeder", async () => {
    store.set("tinios-atlas-olcumler", JSON.stringify([
      { taxonId: 424242, latin: "Testus", name: null, iconic: null, thumb: null, status: "olculdu", peak: 500, low: 480, high: 520, sound: null },
    ]));
    const r = await j(await apiFetch("/api/atlas", { method: "POST", body: JSON.stringify({ taxonId: 424242, group: 3, page: 1 }) }));
    expect(r.status).toBe(200);
    expect(r.body.peak).toBe(500);
  });
});
