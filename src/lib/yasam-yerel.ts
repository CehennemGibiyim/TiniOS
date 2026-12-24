import { allowedMedia } from "./media-hosts";
import type { Branch, Dossier, Stats, TaxonLite, WorldSound } from "./types";

/**
 * Yaşam Ağacı verisinin tarayıcıdan doğrudan çekilen karşılığı.
 *
 * Sunuculu sürümde bu işi `src/lib/taxa.ts` yapar: istekler sunucudan geçer,
 * sonuçlar veritabanında önbelleklenir ve hız sınırı sunucuda uygulanır.
 * Statik (GitHub Pages) sürümde sunucu yoktur; kaynakların tamamı (iNaturalist,
 * GBIF, Wikidata, Wikipedia/Wikimedia Commons, Europe PMC) CORS'a açık
 * herkese açık API'ler olduğu için tarayıcı aynı uçlara doğrudan gider.
 * Önbellek bellek içindedir (sayfa yenilenince sıfırlanır) ve atlas
 * frekansları gömülü `atlas-seed.json` tohumundan eklenir — yani bu ekran
 * yalnızca internet bağlantısı ister, sunucu istemez.
 */

const I = "https://api.inaturalist.org/v1";
const G = "https://api.gbif.org/v1";
const BACKBONE = "d7dddbf4-2cf0-4f39-9b2a-bb099caae36c";
const OPEN = "cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa,cc-by-nd,cc-by-nc-nd";
const DAY = 86400;
const BAGLANTI_HATASI = "Küresel veri tabanlarına ulaşılamadı. Bağlantınızı kontrol edip yeniden deneyin.";

/** Sunucudaki `respond()` ile aynı anlamda, kullanıcıya gösterilen hata. */
export class YasamHatasi extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "YasamHatasi";
    this.status = status;
  }
}
const bulunamadi = () => new YasamHatasi(404, "Bu canlı küresel veri tabanlarında bulunamadı.");

type Photo = { url?: string; square_url?: string; medium_url?: string; large_url?: string; attribution?: string; license_code?: string | null };
type Tx = {
  ancestor_ids?: number[];
  id: number; name: string; rank: string; preferred_common_name?: string; iconic_taxon_name?: string; default_photo?: Photo | null; observations_count?: number;
  ancestors?: Tx[]; wikipedia_summary?: string | null; wikipedia_url?: string | null; conservation_status?: { status_name?: string; status?: string } | null; taxon_photos?: { photo: Photo }[];
};
type Obs = { uri: string; place_guess?: string | null; observed_on?: string | null; taxon?: Tx; sounds: { file_url?: string; file_content_type?: string; attribution?: string; license_code?: string | null }[] };
type GbifMatch = { usageKey?: number; canonicalName?: string; rank?: string; matchType?: string; kingdom?: string; phylum?: string; class?: string; order?: string; family?: string; genus?: string };

export async function getJson<T>(url: string, signal?: AbortSignal | null): Promise<T> {
  const ctrl = new AbortController();
  const sure = setTimeout(() => ctrl.abort(), 20000);
  const dinle = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) ctrl.abort();
    else signal.addEventListener("abort", dinle, { once: true });
  }
  try {
    const r = await fetch(url, { headers: { accept: "application/json" }, signal: ctrl.signal });
    if (r.status === 429) throw new YasamHatasi(429, "iNaturalist istek sınırına ulaşıldı. Bir dakika sonra yeniden deneyin.");
    if (!r.ok) throw new YasamHatasi(502, BAGLANTI_HATASI);
    return (await r.json()) as T;
  } catch (e) {
    if (e instanceof YasamHatasi) throw e;
    if (signal?.aborted) throw e;
    throw new YasamHatasi(502, BAGLANTI_HATASI);
  } finally {
    clearTimeout(sure);
    if (signal) signal.removeEventListener("abort", dinle);
  }
}

/* Bellek içi önbellek (sunucudaki veritabanı önbelleğinin karşılığı) */
type Kayit = { at: number; value: unknown };
const onbellek = new Map<string, Kayit>();
export function yasamOnbellegiTemizle(): void {
  onbellek.clear();
}
async function onbellekli<T>(key: string, ttlSn: number, make: () => Promise<T>): Promise<T> {
  const row = onbellek.get(key);
  if (row && Date.now() - row.at < ttlSn * 1000) return row.value as T;
  try {
    const v = await make();
    onbellek.set(key, { at: Date.now(), value: v });
    return v;
  } catch (e) {
    if (row) return row.value as T;
    throw e;
  }
}

/* Gömülü atlas tohumu: ölçülmüş türlerin frekansları (sunucudaki withFreq karşılığı) */
type AtlasSatir = {
  taxonId: number; status: string; peak: number | null; low: number | null; high: number | null;
  sound?: { credit?: string; license?: string; page?: string } | null;
};
let atlasPromise: Promise<{ hz: Map<number, number>; satirlar: AtlasSatir[] }> | null = null;
function atlasVerisi() {
  if (!atlasPromise) {
    atlasPromise = (async () => {
      const mod = (await import("@/data/atlas-seed.json")) as unknown as { default: { rows: AtlasSatir[] } };
      const satirlar = mod.default.rows;
      const hz = new Map<number, number>();
      for (const r of satirlar) if (r.status === "olculdu" && r.peak) hz.set(r.taxonId, r.peak);
      return { hz, satirlar };
    })();
  }
  return atlasPromise;
}
async function withFreq<T extends TaxonLite>(list: T[]): Promise<T[]> {
  if (!list.length) return list;
  const { hz } = await atlasVerisi();
  return list.map((t) => {
    const v = t.id ? hz.get(t.id) : null;
    return v ? { ...t, hz: v } : t;
  });
}
async function atlasValue(id: number | null) {
  if (!id) return null;
  const { satirlar } = await atlasVerisi();
  const row = satirlar.find((r) => r.taxonId === id && r.status === "olculdu");
  if (!row?.peak || !row.low || !row.high || !row.sound) return null;
  return { peak: row.peak, low: row.low, high: row.high, credit: row.sound.credit ?? "", license: row.sound.license ?? "", page: row.sound.page ?? "" };
}

const cap = (s?: string | null) => (s ? s.charAt(0).toLocaleUpperCase("tr") + s.slice(1) : null);

const lite = (t: Tx): TaxonLite => ({
  id: t.id, latin: t.name, name: cap(t.preferred_common_name), rank: t.rank, iconic: t.iconic_taxon_name ?? null,
  thumb: t.default_photo?.license_code ? (t.default_photo.square_url ?? null) : null, count: t.observations_count ?? null,
});

/** Varsayılan fotoğrafı açık lisanslı olmayanlar için açık lisanslı başka bir kare bulur. */
async function withThumbs(list: TaxonLite[], signal?: AbortSignal | null) {
  const missing = list.filter((t) => t.id && !t.thumb).slice(0, 30);
  if (!missing.length) return list;
  try {
    const d = await getJson<{ results: Tx[] }>(`${I}/taxa/${missing.map((t) => t.id).join(",")}`, signal);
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
async function wikidata(term: string, signal?: AbortSignal | null): Promise<{ latin: string; name: string }[]> {
  try {
    const api = "https://www.wikidata.org/w/api.php?format=json&action=";
    const s = await getJson<{ search: { id: string; label?: string }[] }>(`${api}wbsearchentities&language=tr&uselang=tr&type=item&limit=6&search=${encodeURIComponent(term)}&origin=*`, signal);
    if (!s.search.length) return [];
    const e = await getJson<{ entities: Record<string, { claims?: Record<string, { mainsnak: { datavalue?: { value?: unknown } } }[]> }> }>(`${api}wbgetentities&props=claims&ids=${s.search.map((x) => x.id).join("|")}&origin=*`, signal);
    return s.search.flatMap((x) => {
      const v = e.entities[x.id]?.claims?.P225?.[0]?.mainsnak.datavalue?.value;
      return typeof v === "string" ? [{ latin: v, name: x.label ?? v }] : [];
    });
  } catch {
    return [];
  }
}

export function yasamAra(q: string, signal?: AbortSignal | null) {
  const term = q.trim().toLocaleLowerCase("tr");
  return onbellekli<TaxonLite[]>(`ara:${term}`, DAY, async () => {
    const [inat, gbif] = await Promise.allSettled([
      getJson<{ results: Tx[] }>(`${I}/taxa/autocomplete?locale=tr&per_page=14&q=${encodeURIComponent(term)}`, signal),
      getJson<{ canonicalName?: string; rank?: string; kingdom?: string }[]>(`${G}/species/suggest?limit=12&q=${encodeURIComponent(term)}`, signal),
    ]);
    if (inat.status === "rejected" && gbif.status === "rejected") throw inat.reason instanceof YasamHatasi ? inat.reason : new YasamHatasi(502, BAGLANTI_HATASI);
    const out = inat.status === "fulfilled" ? inat.value.results.map(lite) : [];
    const seen = new Set(out.map((t) => t.latin.toLowerCase()));
    const add = (t: Partial<TaxonLite> & { latin: string }) => {
      if (seen.has(t.latin.toLowerCase())) return;
      seen.add(t.latin.toLowerCase());
      out.push({ id: null, name: null, rank: "", iconic: null, thumb: null, count: null, ...t });
    };
    if (out.length < 4) for (const w of await wikidata(term, signal)) add(w);
    if (gbif.status === "fulfilled") for (const g of gbif.value) if (g.canonicalName) add({ latin: g.canonicalName, rank: (g.rank ?? "").toLowerCase(), iconic: g.kingdom ?? null });
    return withFreq(await withThumbs(out.slice(0, 20), signal));
  });
}

/** Bir dalı açar: düğüm, yolu, alt dalları ve ses kaydı olan türleri. */
export function yasamDal(id: number, signal?: AbortSignal | null) {
  return onbellekli<Branch>(`dal:${id}`, 7 * DAY, async () => {
    const [d, c, s] = await Promise.all([
      getJson<{ results: Tx[] }>(`${I}/taxa/${id}?locale=tr`, signal),
      getJson<{ total_results: number; results: Tx[] }>(`${I}/taxa?parent_id=${id}&per_page=60&order_by=observations_count&is_active=true&locale=tr`, signal),
      getJson<{ total_results: number; results: { count: number; taxon: Tx }[] }>(`${I}/observations/species_counts?sounds=true&taxon_id=${id}&per_page=24&locale=tr`, signal),
    ]);
    const node = d.results[0];
    if (!node) throw bulunamadi();
    const [self] = await withThumbs([lite(node)], signal);
    return {
      node: self, path: (node.ancestors ?? []).map(lite),
      children: await withFreq(await withThumbs(c.results.map(lite), signal)), childTotal: c.total_results,
      sounds: await withFreq(await withThumbs(s.results.map((r) => ({ ...lite(r.taxon), count: r.count })), signal)), soundTotal: s.total_results,
    };
  });
}

const license = (code?: string | null) => (code ?? "").toUpperCase().replace("CC-", "CC ");
const formatRank = (type: string) => (/mpeg|mp3/.test(type) ? 0 : /wav/.test(type) ? 1 : 2);

export async function inatSounds(id: number, research: boolean, signal?: AbortSignal | null): Promise<WorldSound[]> {
  const d = await getJson<{ results: Obs[] }>(`${I}/observations?taxon_id=${id}&sounds=true&sound_license=${OPEN}&per_page=30&order_by=votes&locale=tr${research ? "&quality_grade=research" : ""}&origin=*`, signal);
  return d.results
    .flatMap((o) => {
      const s = o.sounds.find((x) => x.file_url && x.license_code && allowedMedia(x.file_url));
      return s ? [{ url: s.file_url!, type: s.file_content_type ?? "", credit: (s.attribution ?? "").replace(/^\(c\) /, "").split(",")[0], license: license(s.license_code), place: o.place_guess ?? null, date: o.observed_on ?? null, page: o.uri, species: o.taxon?.preferred_common_name ?? o.taxon?.name ?? null }] : [];
    })
    .sort((a, b) => formatRank(a.type) - formatRank(b.type))
    .slice(0, 10);
}

const gbifMatch = (latin: string, signal?: AbortSignal | null) => getJson<GbifMatch>(`${G}/species/match?name=${encodeURIComponent(latin)}`, signal);

async function gbifSounds(key: number, signal?: AbortSignal | null): Promise<WorldSound[]> {
  type Occ = { key: number; country?: string; eventDate?: string; media?: { type?: string; format?: string; identifier?: string; creator?: string; rightsHolder?: string; license?: string }[] };
  const d = await getJson<{ results: Occ[] }>(`${G}/occurrence/search?mediaType=Sound&taxonKey=${key}&limit=20`, signal);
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

/** iNaturalist fotoğrafı veya özeti eksikse Wikipedia / Wikimedia Commons'tan çeker. */
async function wikiFallback(latin: string, signal?: AbortSignal | null): Promise<{ image: string | null; imageCredit: string | null; portraitOk: boolean; summary: string | null; wikipedia: string | null }> {
  const empty = { image: null, imageCredit: null, portraitOk: false, summary: null, wikipedia: null };
  try {
    const tr = await getJson<{ query?: { pages?: Record<string, { missing?: string; extract?: string; fullurl?: string; thumbnail?: { source?: string } }> } }>(
      `https://tr.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&titles=${encodeURIComponent(latin)}&prop=extracts|pageimages|info&exintro=1&explaintext=1&inprop=url&pithumbsize=1000`, signal,
    ).catch(() => null);
    const trPage = tr ? Object.values(tr.query?.pages ?? {})[0] : undefined;
    const validTr = trPage && !("missing" in trPage) ? trPage : undefined;

    let image = validTr?.thumbnail?.source && allowedMedia(validTr.thumbnail.source) ? validTr.thumbnail.source : null;
    let summary = validTr?.extract ? validTr.extract.slice(0, 700) : null;
    let wikipedia = validTr?.fullurl ?? null;

    if (!image || !summary) {
      const en = await getJson<{ query?: { pages?: Record<string, { missing?: string; extract?: string; fullurl?: string; thumbnail?: { source?: string } }> } }>(
        `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&titles=${encodeURIComponent(latin)}&prop=extracts|pageimages|info&exintro=1&explaintext=1&inprop=url&pithumbsize=1000`, signal,
      ).catch(() => null);
      const enPage = en ? Object.values(en.query?.pages ?? {})[0] : undefined;
      const validEn = enPage && !("missing" in enPage) ? enPage : undefined;
      if (!image && validEn?.thumbnail?.source && allowedMedia(validEn.thumbnail.source)) image = validEn.thumbnail.source;
      if (!summary && validEn?.extract) summary = validEn.extract.slice(0, 700);
      if (!wikipedia && validEn?.fullurl) wikipedia = validEn.fullurl;
    }

    if (!image) {
      const cm = await getJson<{ query?: { pages?: Record<string, { imageinfo?: { thumburl?: string; url?: string; extmetadata?: { Artist?: { value?: string }; LicenseShortName?: { value?: string } } }[] }> } }>(
        `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=3&gsrsearch=${encodeURIComponent(`${latin} filetype:bitmap`)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1000&iiextmetadatafilter=LicenseShortName|Artist`, signal,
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
async function gbifDossier(latin: string, signal?: AbortSignal | null): Promise<Dossier> {
  const m = await gbifMatch(latin, signal);
  if (!m.usageKey || m.matchType === "NONE" || !m.canonicalName) throw bulunamadi();
  const path = (["kingdom", "phylum", "class", "order", "family", "genus"] as const).flatMap((rank) =>
    m[rank] && m[rank] !== m.canonicalName ? [{ id: null, latin: m[rank]!, name: null, rank, iconic: null, thumb: null, count: null }] : [],
  );
  const [v, sounds, wiki] = await Promise.all([
    getJson<{ results: { vernacularName: string; language: string }[] }>(`${G}/species/${m.usageKey}/vernacularNames?limit=200`, signal).catch(() => ({ results: [] })),
    gbifSounds(m.usageKey, signal).catch(() => []),
    wikiFallback(m.canonicalName, signal),
  ]);
  return {
    id: null, latin: m.canonicalName, name: cap(v.results.find((x) => x.language === "tur")?.vernacularName), rank: (m.rank ?? "").toLowerCase(), iconic: m.kingdom ?? null, path,
    image: wiki.image, imageCredit: wiki.imageCredit, portraitOk: wiki.portraitOk, summary: wiki.summary, wikipedia: wiki.wikipedia, status: null, observations: null, sounds, source: "GBIF", page: `https://www.gbif.org/species/${m.usageKey}`,
  };
}

export function yasamTur(ref: { id?: number; latin?: string }, signal?: AbortSignal | null) {
  return onbellekli<Dossier>(ref.id ? `tur:${ref.id}` : `tur-ad:${ref.latin!.toLowerCase()}`, 3 * DAY, async () => {
    let id = ref.id;
    if (!id) {
      const r = await getJson<{ results: Tx[] }>(`${I}/taxa?per_page=10&locale=tr&q=${encodeURIComponent(ref.latin!)}`, signal);
      id = r.results.find((t) => t.name.toLowerCase() === ref.latin!.toLowerCase())?.id;
      if (!id) return gbifDossier(ref.latin!, signal);
    }
    const t = (await getJson<{ results: Tx[] }>(`${I}/taxa/${id}?locale=tr`, signal)).results[0];
    if (!t) throw bulunamadi();
    const photos = [t.default_photo, ...(t.taxon_photos ?? []).map((p) => p.photo)].filter((p): p is Photo => !!p?.license_code);
    const open = photos.find((p) => !p.license_code!.includes("nd"));
    const photo = open ?? photos[0];
    const src = photo ? (photo.large_url ?? photo.medium_url ?? photo.url?.replace("/square.", "/large.") ?? null) : null;
    const validSrc = src && allowedMedia(src) ? src : null;
    let sounds = await inatSounds(id, true, signal);
    if (!sounds.length) sounds = await inatSounds(id, false, signal);
    if (!sounds.length) {
      const m = await gbifMatch(t.name, signal).catch(() => null);
      if (m?.usageKey && m.matchType === "EXACT") sounds = await gbifSounds(m.usageKey, signal).catch(() => []);
    }
    const cleanSummary = t.wikipedia_summary ? stripMarkup(t.wikipedia_summary) : null;
    const wiki = !validSrc || !cleanSummary ? await wikiFallback(t.name, signal) : null;
    const atlas = await atlasValue(id);
    return {
      id, latin: t.name, name: cap(t.preferred_common_name), rank: t.rank, iconic: t.iconic_taxon_name ?? null, path: (t.ancestors ?? []).map(lite),
      image: validSrc ?? wiki?.image ?? null,
      imageCredit: validSrc ? `${photo?.attribution ?? "iNaturalist"}` : (wiki?.imageCredit ?? null),
      portraitOk: validSrc ? !!open : (wiki?.portraitOk ?? false),
      summary: cleanSummary ?? wiki?.summary ?? null,
      wikipedia: t.wikipedia_url ?? wiki?.wikipedia ?? null,
      status: t.conservation_status?.status_name ?? null, observations: t.observations_count ?? null, sounds, source: "iNaturalist" as const, page: `https://www.inaturalist.org/taxa/${id}`,
      atlas,
    };
  });
}

const KINGDOMS = [["Hayvanlar", 1, 1], ["Bitkiler", 6, 47126], ["Mantarlar", 5, 47170], ["Kromistler", 4, 48222], ["Protozoalar", 7, 47686], ["Bakteriler", 3, 67333], ["Arkeler", 2, 151817]] as const;

export function yasamIstatistik(signal?: AbortSignal | null) {
  return onbellekli<Stats>(`istatistik`, 7 * DAY, async () => {
    const kingdoms = await Promise.all(
      KINGDOMS.map(async ([name, gbif, inatId]) => {
        const [a, b] = await Promise.all([
          getJson<{ count: number }>(`${G}/species/search?datasetKey=${BACKBONE}&highertaxonKey=${gbif}&rank=SPECIES&status=ACCEPTED&limit=0`, signal),
          getJson<{ total_results: number }>(`${I}/observations/species_counts?sounds=true&taxon_id=${inatId}&per_page=1`, signal),
        ]);
        return { name, inatId, known: a.count, recorded: b.total_results };
      }),
    );
    const { satirlar } = await atlasVerisi();
    const measured = satirlar.filter((r) => r.status === "olculdu").length;
    return { at: new Date().toISOString(), kingdoms, known: kingdoms.reduce((s, k) => s + k.known, 0), recorded: kingdoms.reduce((s, k) => s + k.recorded, 0), measured };
  });
}

type LitHit = { id?: string; title?: string; journalTitle?: string; pubYear?: string; authorString?: string; doi?: string; source?: string; citedByCount?: number };

/** Europe PMC üzerinde türün akustik literatürünü tarar (sunuculu `/api/literature` karşılığı). */
export async function yasamLiteratur(latinRaw: string, signal?: AbortSignal | null) {
  const latin = latinRaw.replace(/[^\p{L}\s.-]/gu, "").trim().slice(0, 80);
  if (latin.length < 3) throw new YasamHatasi(400, "Latince ad gerekli.");
  const any = (words: string[]) => `(${words.flatMap((w) => [`TITLE:${w}`, `ABSTRACT:${w}`]).join(" OR ")})`;
  const topic = any(["acoustic", "acoustics", "bioacoustic", "vocalization", "vocalizations", "vocalisation", "birdsong", "infrasound", "ultrasonic", "echolocation", "stridulation", '"calling song"', '"sound production"', '"acoustic communication"', '"fundamental frequency"', "vibration"]);
  const query = `${any([`"${latin}"`])} AND ${topic}`;
  try {
    const d = await getJson<{ hitCount?: number; resultList?: { result?: LitHit[] } }>(
      `https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=8&query=${encodeURIComponent(query)}`, signal,
    );
    return {
      total: d.hitCount ?? 0,
      items: (d.resultList?.result ?? []).map((h) => ({
        title: (h.title ?? "Başlıksız").replace(/<[^>]+>/g, "").replace(/&lt;[^&]*&gt;/g, ""),
        journal: h.journalTitle ?? "", year: h.pubYear ?? "", authors: (h.authorString ?? "").split(",")[0], cited: h.citedByCount ?? 0,
        url: h.doi ? `https://doi.org/${h.doi}` : `https://europepmc.org/article/${h.source}/${h.id}`,
      })),
    };
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new YasamHatasi(502, "Europe PMC şu anda yanıt vermiyor. Biraz sonra yeniden deneyin.");
  }
}
