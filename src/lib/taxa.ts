import { cached, getJson, NotFound } from "./external";
import { allowedMedia } from "./media-hosts";
import type { Branch, Dossier, Stats, TaxonLite, WorldSound } from "./types";

const I = "https://api.inaturalist.org/v1";
const G = "https://api.gbif.org/v1";
const BACKBONE = "d7dddbf4-2cf0-4f39-9b2a-bb099caae36c";
const OPEN = "cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa,cc-by-nd,cc-by-nc-nd";
const DAY = 86400;

type Photo = { url?: string; square_url?: string; medium_url?: string; large_url?: string; attribution?: string; license_code?: string | null };
type Tx = {
  ancestor_ids?: number[];
  id: number; name: string; rank: string; preferred_common_name?: string; iconic_taxon_name?: string; default_photo?: Photo | null; observations_count?: number;
  ancestors?: Tx[]; wikipedia_summary?: string | null; wikipedia_url?: string | null; conservation_status?: { status_name?: string; status?: string } | null; taxon_photos?: { photo: Photo }[];
};
type Obs = { uri: string; place_guess?: string | null; observed_on?: string | null; taxon?: Tx; sounds: { file_url?: string; file_content_type?: string; attribution?: string; license_code?: string | null }[] };
type GbifMatch = { usageKey?: number; canonicalName?: string; rank?: string; matchType?: string; kingdom?: string; phylum?: string; class?: string; order?: string; family?: string; genus?: string };

const cap = (s?: string | null) => (s ? s.charAt(0).toLocaleUpperCase("tr") + s.slice(1) : null);

const lite = (t: Tx): TaxonLite => ({
  id: t.id, latin: t.name, name: cap(t.preferred_common_name), rank: t.rank, iconic: t.iconic_taxon_name ?? null,
  thumb: t.default_photo?.license_code ? (t.default_photo.square_url ?? null) : null, count: t.observations_count ?? null,
});

/** Varsayılan fotoğrafı açık lisanslı olmayanlar için açık lisanslı başka bir kare bulur. */
async function withThumbs(list: TaxonLite[]) {
  const missing = list.filter((t) => t.id && !t.thumb).slice(0, 30);
  if (!missing.length) return list;
  try {
    const d = await getJson<{ results: Tx[] }>(`${I}/taxa/${missing.map((t) => t.id).join(",")}`);
    const found = new Map(
      d.results.map((t) => {
        const p = (t.taxon_photos ?? []).map((x) => x.photo).find((x) => x.license_code);
        return [t.id, p?.square_url ?? p?.url ?? null];
      }),
    );
    return list.map((t) => (t.thumb || !t.id ? t : { ...t, thumb: found.get(t.id) ?? null }));
  } catch {
    return list;
  }
}

/** Wikidata’daki Türkçe adlardan Latince adlara ulaşır. */
async function wikidata(term: string): Promise<{ latin: string; name: string }[]> {
  try {
    const api = "https://www.wikidata.org/w/api.php?format=json&action=";
    const s = await getJson<{ search: { id: string; label?: string }[] }>(`${api}wbsearchentities&language=tr&uselang=tr&type=item&limit=6&search=${encodeURIComponent(term)}`);
    if (!s.search.length) return [];
    const e = await getJson<{ entities: Record<string, { claims?: Record<string, { mainsnak: { datavalue?: { value?: unknown } } }[]> }> }>(`${api}wbgetentities&props=claims&ids=${s.search.map((x) => x.id).join("|")}`);
    return s.search.flatMap((x) => {
      const v = e.entities[x.id]?.claims?.P225?.[0]?.mainsnak.datavalue?.value;
      return typeof v === "string" ? [{ latin: v, name: x.label ?? v }] : [];
    });
  } catch {
    return [];
  }
}

export function searchTaxa(q: string) {
  const term = q.trim().toLocaleLowerCase("tr");
  return cached<TaxonLite[]>(`ara:${term}`, DAY, async () => {
    const [inat, gbif] = await Promise.allSettled([
      getJson<{ results: Tx[] }>(`${I}/taxa/autocomplete?locale=tr&per_page=14&q=${encodeURIComponent(term)}`),
      getJson<{ canonicalName?: string; rank?: string; kingdom?: string }[]>(`${G}/species/suggest?limit=12&q=${encodeURIComponent(term)}`),
    ]);
    if (inat.status === "rejected" && gbif.status === "rejected") throw new Error("kaynak yok");
    const out = inat.status === "fulfilled" ? inat.value.results.map(lite) : [];
    const seen = new Set(out.map((t) => t.latin.toLowerCase()));
    const add = (t: Partial<TaxonLite> & { latin: string }) => {
      if (seen.has(t.latin.toLowerCase())) return;
      seen.add(t.latin.toLowerCase());
      out.push({ id: null, name: null, rank: "", iconic: null, thumb: null, count: null, ...t });
    };
    if (out.length < 4) for (const w of await wikidata(term)) add(w);
    if (gbif.status === "fulfilled") for (const g of gbif.value) if (g.canonicalName) add({ latin: g.canonicalName, rank: (g.rank ?? "").toLowerCase(), iconic: g.kingdom ?? null });
    return withThumbs(out.slice(0, 20));
  });
}

/** Bir grubun açık lisanslı ses kaydı olan türleri, gözlem sayısına göre sayfalı. */
export function soundingSpecies(group: number, page: number) {
  return cached<{ total: number; cards: { id: number; latin: string; name: string | null; iconic: string | null; thumb: string | null; ancestors: number[] }[] }>(`sesliler2:${group}:${page}`, DAY, async () => {
    const d = await getJson<{ total_results: number; results: { taxon: Tx }[] }>(`${I}/observations/species_counts?sounds=true&sound_license=${OPEN}&taxon_id=${group}&per_page=100&page=${page}&locale=tr`);
    return {
      total: d.total_results,
      cards: d.results.map(({ taxon: t }) => ({ id: t.id, latin: t.name, name: cap(t.preferred_common_name), iconic: t.iconic_taxon_name ?? null, thumb: t.default_photo?.license_code ? (t.default_photo.square_url ?? null) : null, ancestors: t.ancestor_ids ?? [] })),
    };
  });
}

export async function taxonCard(id: number) {
  const t = (await getJson<{ results: Tx[] }>(`${I}/taxa/${id}?locale=tr`)).results[0];
  if (!t) throw new NotFound();
  const photo = [t.default_photo, ...(t.taxon_photos ?? []).map((p) => p.photo)].find((p) => p?.license_code);
  return { latin: t.name, name: cap(t.preferred_common_name), iconic: t.iconic_taxon_name ?? null, thumb: photo?.square_url ?? photo?.url ?? null, ancestors: t.ancestor_ids ?? (t.ancestors ?? []).map((a) => a.id) };
}

export function branch(id: number) {
  return cached<Branch>(`dal:${id}`, 7 * DAY, async () => {
    const [d, c, s] = await Promise.all([
      getJson<{ results: Tx[] }>(`${I}/taxa/${id}?locale=tr`),
      getJson<{ total_results: number; results: Tx[] }>(`${I}/taxa?parent_id=${id}&per_page=60&order_by=observations_count&is_active=true&locale=tr`),
      getJson<{ total_results: number; results: { count: number; taxon: Tx }[] }>(`${I}/observations/species_counts?sounds=true&taxon_id=${id}&per_page=24&locale=tr`),
    ]);
    const node = d.results[0];
    if (!node) throw new NotFound();
    const [self] = await withThumbs([lite(node)]);
    return {
      node: self, path: (node.ancestors ?? []).map(lite), children: await withThumbs(c.results.map(lite)), childTotal: c.total_results,
      sounds: await withThumbs(s.results.map((r) => ({ ...lite(r.taxon), count: r.count }))), soundTotal: s.total_results,
    };
  });
}

const license = (code?: string | null) => (code ?? "").toUpperCase().replace("CC-", "CC ");
const formatRank = (type: string) => (/mpeg|mp3/.test(type) ? 0 : /wav/.test(type) ? 1 : 2);

export async function inatSounds(id: number, research: boolean): Promise<WorldSound[]> {
  const d = await getJson<{ results: Obs[] }>(`${I}/observations?taxon_id=${id}&sounds=true&sound_license=${OPEN}&per_page=30&order_by=votes&locale=tr${research ? "&quality_grade=research" : ""}`);
  return d.results
    .flatMap((o) => {
      const s = o.sounds.find((x) => x.file_url && x.license_code && allowedMedia(x.file_url));
      return s ? [{ url: s.file_url!, type: s.file_content_type ?? "", credit: (s.attribution ?? "").replace(/^\(c\) /, "").split(",")[0], license: license(s.license_code), place: o.place_guess ?? null, date: o.observed_on ?? null, page: o.uri, species: o.taxon?.preferred_common_name ?? o.taxon?.name ?? null }] : [];
    })
    .sort((a, b) => formatRank(a.type) - formatRank(b.type))
    .slice(0, 10);
}

const gbifMatch = (latin: string) => getJson<GbifMatch>(`${G}/species/match?name=${encodeURIComponent(latin)}`);

async function gbifSounds(key: number): Promise<WorldSound[]> {
  type Occ = { key: number; country?: string; eventDate?: string; media?: { type?: string; format?: string; identifier?: string; creator?: string; rightsHolder?: string; license?: string }[] };
  const d = await getJson<{ results: Occ[] }>(`${G}/occurrence/search?mediaType=Sound&taxonKey=${key}&limit=20`);
  return d.results
    .flatMap((o) => {
      const m = (o.media ?? []).find((x) => x.type === "Sound" && x.identifier && x.license && allowedMedia(x.identifier));
      if (!m) return [];
      const lic = m.license!.match(/licenses\/([a-z-]+)|zero/);
      return [{ url: m.identifier!, type: m.format ?? "", credit: m.creator ?? m.rightsHolder ?? "GBIF katkıcısı", license: lic ? (lic[1] ? `CC ${lic[1].toUpperCase()}` : "CC0") : "Lisans sayfada", place: o.country ?? null, date: o.eventDate?.slice(0, 10) ?? null, page: `https://www.gbif.org/occurrence/${o.key}`, species: null }];
    })
    .slice(0, 8);
}

const stripMarkup = (s?: string) => (s ?? "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

/** iNaturalist fotoğrafı veya özeti eksikse (bakteri, arke, GBIF türleri) Wikipedia / Wikimedia Commons'tan çeker. */
async function wikiFallback(latin: string): Promise<{ image: string | null; imageCredit: string | null; portraitOk: boolean; summary: string | null; wikipedia: string | null }> {
  const empty = { image: null, imageCredit: null, portraitOk: false, summary: null, wikipedia: null };
  try {
    const tr = await getJson<{ query?: { pages?: Record<string, { missing?: string; extract?: string; fullurl?: string; thumbnail?: { source?: string } }> } }>(
      `https://tr.wikipedia.org/w/api.php?action=query&format=json&redirects=1&titles=${encodeURIComponent(latin)}&prop=extracts|pageimages|info&exintro=1&explaintext=1&inprop=url&pithumbsize=1000`,
    ).catch(() => null);
    const trPage = tr ? Object.values(tr.query?.pages ?? {})[0] : undefined;
    const validTr = trPage && !("missing" in trPage) ? trPage : undefined;

    let image = validTr?.thumbnail?.source && allowedMedia(validTr.thumbnail.source) ? validTr.thumbnail.source : null;
    let summary = validTr?.extract ? validTr.extract.slice(0, 700) : null;
    let wikipedia = validTr?.fullurl ?? null;

    if (!image || !summary) {
      const en = await getJson<{ query?: { pages?: Record<string, { missing?: string; extract?: string; fullurl?: string; thumbnail?: { source?: string } }> } }>(
        `https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&titles=${encodeURIComponent(latin)}&prop=extracts|pageimages|info&exintro=1&explaintext=1&inprop=url&pithumbsize=1000`,
      ).catch(() => null);
      const enPage = en ? Object.values(en.query?.pages ?? {})[0] : undefined;
      const validEn = enPage && !("missing" in enPage) ? enPage : undefined;
      if (!image && validEn?.thumbnail?.source && allowedMedia(validEn.thumbnail.source)) image = validEn.thumbnail.source;
      if (!summary && validEn?.extract) summary = validEn.extract.slice(0, 700);
      if (!wikipedia && validEn?.fullurl) wikipedia = validEn.fullurl;
    }

    if (!image) {
      const cm = await getJson<{ query?: { pages?: Record<string, { imageinfo?: { thumburl?: string; url?: string; extmetadata?: { Artist?: { value?: string }; LicenseShortName?: { value?: string } } }[] }> } }>(
        `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=3&gsrsearch=${encodeURIComponent(`${latin} filetype:bitmap`)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1000&iiextmetadatafilter=LicenseShortName|Artist`,
      ).catch(() => null);
      for (const page of Object.values(cm?.query?.pages ?? {})) {
        const ii = page.imageinfo?.[0];
        const src = ii?.thumburl ?? ii?.url;
        const lic = stripMarkup(ii?.extmetadata?.LicenseShortName?.value);
        if (src && allowedMedia(src) && !/svg|tiff/i.test(src)) {
          image = src;
          const artist = stripMarkup(ii?.extmetadata?.Artist?.value).slice(0, 60) || "Wikimedia Commons";
          return { image, imageCredit: `${artist}${lic ? ` · ${lic}` : ""}`, portraitOk: !/nd/i.test(lic), summary, wikipedia };
        }
      }
    }

    if (image) {
      return { image, imageCredit: "Wikimedia Commons / Wikipedia", portraitOk: true, summary, wikipedia };
    }
    return { ...empty, summary, wikipedia };
  } catch {
    return empty;
  }
}

/** iNaturalist’te olmayan adlar için GBIF’ten temel dosya */
async function gbifDossier(latin: string): Promise<Dossier> {
  const m = await gbifMatch(latin);
  if (!m.usageKey || m.matchType === "NONE" || !m.canonicalName) throw new NotFound();
  const path = (["kingdom", "phylum", "class", "order", "family", "genus"] as const).flatMap((rank) =>
    m[rank] && m[rank] !== m.canonicalName ? [{ id: null, latin: m[rank]!, name: null, rank, iconic: null, thumb: null, count: null }] : [],
  );
  const [v, sounds, wiki] = await Promise.all([
    getJson<{ results: { vernacularName: string; language: string }[] }>(`${G}/species/${m.usageKey}/vernacularNames?limit=200`).catch(() => ({ results: [] })),
    gbifSounds(m.usageKey).catch(() => []),
    wikiFallback(m.canonicalName),
  ]);
  return {
    id: null, latin: m.canonicalName, name: cap(v.results.find((x) => x.language === "tur")?.vernacularName), rank: (m.rank ?? "").toLowerCase(), iconic: m.kingdom ?? null, path,
    image: wiki.image, imageCredit: wiki.imageCredit, portraitOk: wiki.portraitOk, summary: wiki.summary, wikipedia: wiki.wikipedia, status: null, observations: null, sounds, source: "GBIF", page: `https://www.gbif.org/species/${m.usageKey}`,
  };
}

export function dossier(ref: { id?: number; latin?: string }) {
  return cached<Dossier>(ref.id ? `tur:${ref.id}` : `tur-ad:${ref.latin!.toLowerCase()}`, 3 * DAY, async () => {
    let id = ref.id;
    if (!id) {
      const r = await getJson<{ results: Tx[] }>(`${I}/taxa?per_page=10&locale=tr&q=${encodeURIComponent(ref.latin!)}`);
      id = r.results.find((t) => t.name.toLowerCase() === ref.latin!.toLowerCase())?.id;
      if (!id) return gbifDossier(ref.latin!);
    }
    const t = (await getJson<{ results: Tx[] }>(`${I}/taxa/${id}?locale=tr`)).results[0];
    if (!t) throw new NotFound();
    const photos = [t.default_photo, ...(t.taxon_photos ?? []).map((p) => p.photo)].filter((p): p is Photo => !!p?.license_code);
    const open = photos.find((p) => !p.license_code!.includes("nd"));
    const photo = open ?? photos[0];
    const src = photo ? (photo.large_url ?? photo.medium_url ?? photo.url?.replace("/square.", "/large.") ?? null) : null;
    const validSrc = src && allowedMedia(src) ? src : null;
    let sounds = await inatSounds(id, true);
    if (!sounds.length) sounds = await inatSounds(id, false);
    if (!sounds.length) {
      const m = await gbifMatch(t.name).catch(() => null);
      if (m?.usageKey && m.matchType === "EXACT") sounds = await gbifSounds(m.usageKey).catch(() => []);
    }
    const cleanSummary = t.wikipedia_summary ? stripMarkup(t.wikipedia_summary) : null;
    const wiki = !validSrc || !cleanSummary ? await wikiFallback(t.name) : null;
    return {
      id, latin: t.name, name: cap(t.preferred_common_name), rank: t.rank, iconic: t.iconic_taxon_name ?? null, path: (t.ancestors ?? []).map(lite),
      image: validSrc ?? wiki?.image ?? null,
      imageCredit: validSrc ? `${photo?.attribution ?? "iNaturalist"}` : (wiki?.imageCredit ?? null),
      portraitOk: validSrc ? !!open : (wiki?.portraitOk ?? false),
      summary: cleanSummary ?? wiki?.summary ?? null,
      wikipedia: t.wikipedia_url ?? wiki?.wikipedia ?? null,
      status: t.conservation_status?.status_name ?? null, observations: t.observations_count ?? null, sounds, source: "iNaturalist", page: `https://www.inaturalist.org/taxa/${id}`,
    };
  });
}

const KINGDOMS = [["Hayvanlar", 1, 1], ["Bitkiler", 6, 47126], ["Mantarlar", 5, 47170], ["Kromistler", 4, 48222], ["Protozoalar", 7, 47686], ["Bakteriler", 3, 67333], ["Arkeler", 2, 151817]] as const;

export function stats() {
  return cached<Stats>("istatistik", 7 * DAY, async () => {
    const kingdoms = await Promise.all(
      KINGDOMS.map(async ([name, gbif, inatId]) => {
        const [a, b] = await Promise.all([
          getJson<{ count: number }>(`${G}/species/search?datasetKey=${BACKBONE}&highertaxonKey=${gbif}&rank=SPECIES&status=ACCEPTED&limit=0`),
          getJson<{ total_results: number }>(`${I}/observations/species_counts?sounds=true&taxon_id=${inatId}&per_page=1`),
        ]);
        return { name, inatId, known: a.count, recorded: b.total_results };
      }),
    );
    return { at: new Date().toISOString(), kingdoms, known: kingdoms.reduce((s, k) => s + k.known, 0), recorded: kingdoms.reduce((s, k) => s + k.recorded, 0) };
  });
}
