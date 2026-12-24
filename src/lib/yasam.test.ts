import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Statik (sunuculu olmayan) Yaşam Ağacı akışları: tarayıcı, iNaturalist/GBIF/
 * Europe PMC uçlarına doğrudan gider. Burada dış ağ sahte `fetch` ile
 * taklit edilir; akışın tamamı (dal açma → tür dosyası → arama → istatistik)
 * sunucusuz çalışmalıdır.
 */

type LocalApi = typeof import("./localApi");
let apiFetch: LocalApi["apiFetch"];
let yasamOnbellegiTemizle: () => void;
const store = new Map<string, string>();

const turnaPhoto = {
  license_code: "cc-by",
  square_url: "https://static.inaturalist.org/photos/13745/square.jpg",
  medium_url: "https://static.inaturalist.org/photos/13745/medium.jpg",
  large_url: "https://static.inaturalist.org/photos/13745/large.jpg",
  url: "https://static.inaturalist.org/photos/13745/original.jpg",
  attribution: "(c) Testci",
};
const turna = {
  id: 41, name: "Grus grus", rank: "species", preferred_common_name: "turna", iconic_taxon_name: "Aves",
  default_photo: turnaPhoto, observations_count: 123,
  ancestors: [
    { id: 48460, name: "Life", rank: "kingdom" },
    { id: 1, name: "Animalia", rank: "kingdom", preferred_common_name: "hayvanlar", iconic_taxon_name: "Animalia", default_photo: turnaPhoto },
  ],
  taxon_photos: [{ photo: turnaPhoto }],
  wikipedia_summary: "Turna, <b>Grus grus</b> &amp; akrabaları.",
  wikipedia_url: "https://tr.wikipedia.org/wiki/Grus_grus",
  conservation_status: { status_name: "Asgari endişe" },
};
const kok = { id: 48460, name: "Life", rank: "kingdom", ancestors: [] };

const mod = { hiz: false };

function cevap(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

async function sahteFetch(input: RequestInfo | URL): Promise<Response> {
  const url = String(input);
  if (mod.hiz && url.includes("api.inaturalist.org")) return cevap({ error: "rate" }, 429);
  if (url.includes("www.wikidata.org")) {
    if (url.includes("wbsearchentities")) return cevap({ search: [] });
    return cevap({ entities: {} });
  }
  if (url.includes("tr.wikipedia.org") || url.includes("en.wikipedia.org") || url.includes("commons.wikimedia.org")) {
    return cevap({ query: { pages: { "1": { missing: "" } } } });
  }
  if (url.includes("www.ebi.ac.uk/europepmc")) {
    return cevap({ hitCount: 1, resultList: { result: [{ title: "<i>Grus</i> sesi üzerine", journalTitle: "Bioacoustics", pubYear: "2024", authorString: "Yılmaz A, Demir B", citedByCount: 7, doi: "10.1000/test" }] } });
  }
  if (url.includes("api.gbif.org")) {
    if (url.includes("/species/suggest")) return cevap([]);
    if (url.includes("/species/search")) return cevap({ count: 100 });
    if (url.includes("/species/match")) return cevap({ usageKey: 999001, canonicalName: "Grus grus", rank: "SPECIES", matchType: "EXACT", kingdom: "Animalia" });
    if (url.includes("/vernacularNames")) return cevap({ results: [{ vernacularName: "turna", language: "tur" }] });
    if (url.includes("/occurrence/search")) return cevap({ results: [] });
    return cevap({});
  }
  if (url.includes("api.inaturalist.org")) {
    if (url.includes("/observations/species_counts")) {
      if (url.includes("per_page=1")) return cevap({ total_results: 10, results: [] });
      if (url.includes("taxon_id=48460")) return cevap({ total_results: 1, results: [{ count: 5, taxon: turna }] });
      return cevap({ total_results: 0, results: [] });
    }
    if (url.includes("/taxa/autocomplete")) return cevap({ results: [{ ...turna, default_photo: null, taxon_photos: [] }] });
    if (url.includes("parent_id=48460")) return cevap({ total_results: 1, results: [turna] });
    if (url.includes("/observations?")) {
      return cevap({
        results: [{
          uri: "https://www.inaturalist.org/observations/1", place_guess: "Ankara", observed_on: "2024-05-01",
          taxon: { preferred_common_name: "turna" },
          sounds: [{ file_url: "https://static.inaturalist.org/sounds/1.mp3", file_content_type: "audio/mpeg", attribution: "(c) Testci, CC", license_code: "cc-by" }],
        }],
      });
    }
    const m = url.match(/\/taxa\/(\d+)/);
    if (m) {
      const id = Number(m[1]);
      if (id === 48460) return cevap({ results: [kok] });
      if (id === 41) return cevap({ results: [turna] });
      return cevap({ results: [] });
    }
    return cevap({ results: [] });
  }
  return cevap({}, 404);
}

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
  vi.stubGlobal("fetch", sahteFetch);
  vi.resetModules();
  ({ apiFetch } = await import("./localApi"));
  ({ yasamOnbellegiTemizle } = await import("./yasam-yerel"));
});

beforeEach(() => {
  store.clear();
  mod.hiz = false;
  yasamOnbellegiTemizle();
});

const j = async (r: Response) => ({ status: r.status, body: (await r.json()) as Record<string, unknown> });

describe("statik Yaşam Ağacı (tarayıcıdan doğrudan)", () => {
  it("kök dalı açar; çocuk ve sesler gelir, atlas frekansı gömülü tohumdan eklenir", async () => {
    const r = await j(await apiFetch("/api/yasam/dal?id=48460"));
    expect(r.status).toBe(200);
    const b = r.body as {
      node: { id: number; latin: string };
      children: { id: number | null; latin: string; hz?: number }[];
      childTotal: number;
      sounds: { id: number | null; count: number | null; hz?: number }[];
      soundTotal: number;
    };
    expect(b.node.id).toBe(48460);
    expect(b.children[0].latin).toBe("Grus grus");
    expect(b.childTotal).toBe(1);
    expect(b.soundTotal).toBe(1);
    expect(b.sounds[0].count).toBe(5);
    // Grus grus (41) atlas tohumunda ölçülmüş: 921,6 Hz
    expect(b.children[0].hz).toBeCloseTo(921.6, 0);
    expect(b.sounds[0].hz).toBeCloseTo(921.6, 0);
  });

  it("geçersiz dal kimliğine 400 döner", async () => {
    const r = await j(await apiFetch("/api/yasam/dal?id=abc"));
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("Geçersiz dal.");
  });

  it("bilinmeyen dala 404 döner", async () => {
    const r = await j(await apiFetch("/api/yasam/dal?id=999999"));
    expect(r.status).toBe(404);
    expect(String(r.body.error)).toContain("bulunamadı");
  });

  it("hız sınırını Türkçe 429'a çevirir", async () => {
    mod.hiz = true;
    const r = await j(await apiFetch("/api/yasam/dal?id=555000"));
    expect(r.status).toBe(429);
    expect(String(r.body.error)).toContain("istek sınırına ulaşıldı");
  });

  it("tür dosyası: fotoğraf, özet, ses ve atlas ölçümü (sunucusuz)", async () => {
    const r = await j(await apiFetch("/api/yasam/tur?id=41"));
    expect(r.status).toBe(200);
    const d = r.body as {
      latin: string; name: string | null; image: string | null; summary: string | null;
      sounds: { url: string; license: string }[];
      atlas: { peak: number } | null; source: string;
    };
    expect(d.latin).toBe("Grus grus");
    expect(d.image).toContain("large.jpg");
    expect(d.summary).toContain("Turna");
    expect(d.sounds).toHaveLength(1);
    expect(d.sounds[0].license).toBe("CC BY");
    expect(d.atlas?.peak).toBeCloseTo(921.6, 0);
    expect(d.source).toBe("iNaturalist");
  });

  it("arama sonuçlarını döndürür; iki harften kısa sorguda boş liste", async () => {
    const r = await j(await apiFetch("/api/yasam/ara?q=turna"));
    expect(r.status).toBe(200);
    const items = r.body as unknown as { latin: string }[];
    expect(items.some((t) => t.latin === "Grus grus")).toBe(true);
    const k = await j(await apiFetch("/api/yasam/ara?q=t"));
    expect(k.status).toBe(200);
    expect(k.body).toEqual([]);
  });

  it("istatistik: GBIF sayımları + gömülü atlas ölçüm sayısı", async () => {
    const r = await j(await apiFetch("/api/istatistik"));
    expect(r.status).toBe(200);
    const s = r.body as { known: number; recorded: number; measured?: number; kingdoms: unknown[] };
    expect(s.known).toBe(700);
    expect(s.recorded).toBe(70);
    expect(s.measured).toBe(431);
    expect(s.kingdoms).toHaveLength(7);
  });

  it("literatür taraması Europe PMC üzerinden çalışır", async () => {
    const r = await j(await apiFetch("/api/literature?latin=Grus%20grus"));
    expect(r.status).toBe(200);
    const lit = r.body as { total: number; items: { title: string; url: string }[] };
    expect(lit.total).toBe(1);
    expect(lit.items[0].title).toBe("Grus sesi üzerine");
    expect(lit.items[0].url).toBe("https://doi.org/10.1000/test");
    const bad = await j(await apiFetch("/api/literature?latin=ab"));
    expect(bad.status).toBe(400);
  });
});
