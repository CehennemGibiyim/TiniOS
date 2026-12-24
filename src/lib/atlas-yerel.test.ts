import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { atlasGrubuYerel, atlasOlcuYerel, atlasSatirlariYerel } from "./atlas-yerel";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
  configurable: true,
});

const jsonRes = (body: unknown, status = 200) =>
  ({ ok: status < 400, status, json: async () => body, text: async () => "", headers: { get: () => null } }) as unknown as Response;

const takson = (id: number, name: string) => ({
  taxon: { id, name, preferred_common_name: "örnek", iconic_taxon_name: "Aves", ancestor_ids: [7251], default_photo: null },
});

beforeEach(() => store.clear());
afterEach(() => vi.unstubAllGlobals());

describe("atlas paylaşımı", () => {
  it("tohum + yerel ölçümler birleşir, yerel tohumun üstüne yazılır", async () => {
    store.set("tinios-atlas-olcumler", JSON.stringify([
      { taxonId: 41, latin: "Grus grus", name: "Turna", iconic: "Aves", thumb: null, status: "olculdu", peak: 100, low: 90, high: 110, sound: null },
    ]));
    const rows = await atlasSatirlariYerel();
    const turna = rows.find((r) => r.taxonId === 41);
    expect(turna?.peak).toBe(100);
    expect(rows.length).toBeGreaterThan(400);
  });

  it("yerel ölçüm varsa ağı çağırmadan döner", async () => {
    store.set("tinios-atlas-olcumler", JSON.stringify([
      { taxonId: 777, latin: "X-us", name: null, iconic: null, thumb: null, status: "belirsiz", peak: 440, low: null, high: null, sound: null },
    ]));
    vi.stubGlobal("fetch", async () => {
      throw new Error("çağrılmamalı");
    });
    const row = await atlasOlcuYerel({ taxonId: 777, group: null, page: 1 });
    expect(row.peak).toBe(440);
  });

  it("geçersiz takson kimliği 400 döner", async () => {
    await expect(atlasOlcuYerel({ taxonId: "yok", group: null, page: 1 })).rejects.toMatchObject({ status: 400 });
  });
});

describe("atlasGrubuYerel", () => {
  it("işlenmiş türleri kuyruktan çıkarır", async () => {
    vi.stubGlobal("fetch", async () =>
      jsonRes({ total_results: 250, results: [takson(41, "Grus grus"), takson(999001, "Yeni-us")] }),
    );
    const g = await atlasGrubuYerel(3, 1);
    expect(g.total).toBe(250);
    expect(g.queue).toContain(999001);
    expect(g.queue).not.toContain(41); // tohumda işlenmiş
    expect(g.more).toBe(true);
  });
});
