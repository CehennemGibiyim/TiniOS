import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { videos } from "@/db/schema";
import lineages from "@/data/lineage.json";
import { seed } from "@/data/species";
import { classOfLineage } from "./doc-classes";
import { cached, getJson, NotFound, UA } from "./external";
import { ensureSeed } from "./server";
import { dossier } from "./taxa";
import type { LibraryVideo, Provider, SourceState, SpeciesVideos } from "./types";

const DAY = 86400;
type Row = typeof videos.$inferSelect;
export const toVideo = (r: Row): LibraryVideo => ({ dbId: r.id, provider: r.provider, id: r.videoId, kind: r.kind, classId: r.classId, title: r.title, channel: r.channel, lang: r.lang, duration: r.duration, thumb: r.thumb, own: r.workspace !== "" });

export async function catalogue(workspace: string | null) {
  await ensureSeed();
  const rows = await db.select().from(videos).where(inArray(videos.workspace, workspace ? ["", workspace] : [""])).orderBy(videos.id);
  return rows.map(toVideo);
}

/* ---- Eşleştirme ---- */
const fold = (s: string) => s.toLocaleLowerCase("tr").replace(/[ıîşğüûöçâ]/g, (c) => ({ "ı": "i", "î": "i", "ş": "s", "ğ": "g", "ü": "u", "û": "u", "ö": "o", "ç": "c", "â": "a" })[c]!);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
type Test = (title: string) => boolean;
/**
 * Türkçe çekim ekleriyle birlikte tam kelime: "kurt" → kurtlar; kurtuluş değil.
 * Başlık Türkçe harf içeriyorsa harfler olduğu gibi karşılaştırılır ("kurt" ≠ "kürt"); içermiyorsa sadeleştirilir.
 */
const trTest = (stem: string): Test => {
  const make = (w: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escape(w)}(l[ae]r)?([ıiuü]|n?[ıiuü]n|s[ıiuü])?(?![\\p{L}\\p{N}])`, "u");
  const [exact, plain] = [make(stem.toLocaleLowerCase("tr")), make(fold(stem))];
  return (title) => {
    const low = title.toLocaleLowerCase("tr");
    return /[şğıöüç]/.test(low.replace(/ı/g, title.includes("ı") ? "ı" : "i")) ? exact.test(low) : plain.test(fold(title));
  };
};
const enTest = (word: string): Test => {
  const re = new RegExp(`(^|[^a-z0-9])${escape(fold(word))}(e?s)?(?![a-z0-9])`);
  return (title) => re.test(fold(title));
};

/** "Kambur balina" → balina, "Bal arısı" → arı, "Mississipi Timsahı" → timsah */
export function headNoun(name: string) {
  const words = name.replace(/\(.*?\)/g, "").trim().toLocaleLowerCase("tr").split(/\s+/);
  let w = words[words.length - 1] ?? "";
  // "guguk kuşu", "palyaço balığı": son kelime çok genel, adın tamamı aranır
  if (words.length > 1 && /^(kuş|balı[kğ]|ağa[cç]|böce[kğ]|çiçe[kğ]|bitki|hayvan|bakteri|kelebe[kğ]|ot|solucan|virüs)/.test(w)) return words.join(" ");
  if (words.length > 1) {
    if (/[aeıioöuü]s[ıiuü]$/.test(w)) w = w.slice(0, -2);
    else if (/[^aeıioöuü][ıiuü]$/.test(w) && w.length >= 4) w = w.slice(0, -1);
  }
  w = w.replace(/l[ae]r$/, "").replace(/^bozkurt$/, "kurt").replace(/^bozayı$/, "ayı");
  return w.replace(/ğ$/, "k").replace(/b$/, "p");
}

/** Akraba grubun gündelik adları: tür adı hiçbir başlıkta geçmese de yakın belgeseller bulunur. Özelden genele. */
const GROUP_WORDS: Record<string, [tr: string[], en: string[]]> = {
  Canis: [["kurt"], ["wolf", "wolves"]], Vulpes: [["tilki"], ["fox", "foxes"]], Panthera: [["aslan", "kaplan", "leopar"], ["lion", "tiger", "leopard"]], Felidae: [["kedi", "aslan", "vaşak"], ["cat", "lion"]], Ursidae: [["ayı"], ["bear"]],
  Pinnipedia: [["fok"], ["seal", "sea lion"]], Mysticeti: [["balina"], ["whale"]], Delphinidae: [["yunus"], ["dolphin"]], Cetacea: [["balina", "yunus"], ["whale", "dolphin"]], Proboscidea: [["fil"], ["elephant"]], Chiroptera: [["yarasa"], ["bat"]], Giraffidae: [["zürafa"], ["giraffe"]], Equidae: [["at", "zebra"], ["horse", "zebra"]], Primates: [["maymun", "goril"], ["monkey", "ape", "gorilla"]], Castoridae: [["kunduz"], ["beaver"]],
  Strigiformes: [["baykuş"], ["owl"]], Accipitriformes: [["kartal", "şahin"], ["eagle", "hawk", "birds of prey"]], Falconiformes: [["şahin"], ["falcon", "birds of prey"]], Sphenisciformes: [["penguen"], ["penguin"]], Trochilidae: [["sinekkuşu"], ["hummingbird"]], Ciconiiformes: [["leylek"], ["stork"]], Psittaciformes: [["papağan"], ["parrot"]], Anseriformes: [["ördek"], ["water bird", "duck"]], Passeriformes: [["ötücü kuş"], ["song bird", "our common birds"]],
  Serpentes: [["yılan", "anakonda", "piton"], ["snake"]], Testudines: [["kaplumbağa"], ["turtle"]], Crocodylia: [["timsah"], ["alligator", "crocodile"]], Varanidae: [["komodo"], ["komodo"]], Lacertilia: [["kertenkele"], ["lizard"]],
  Anura: [["kurbağa"], ["frog", "toad"]], Caudata: [["semender"], ["salamander"]],
  Elasmobranchii: [["köpekbalığı", "köpek balığı"], ["shark"]], Salmonidae: [["somon"], ["salmon", "trout"]],
  Formicidae: [["karınca"], ["ant"]], Apidae: [["arı"], ["bee", "honeybee"]], Lepidoptera: [["kelebek"], ["butterfly", "butterflies"]], Termitoidae: [["termit"], ["termite"]], Coleoptera: [["böcek"], ["beetle"]], Orthoptera: [["çekirge"], ["grasshopper", "cricket"]], Mantodea: [["peygamberdevesi"], ["mantis"]], Culicidae: [["sivrisinek"], ["mosquito"]],
  Araneae: [["örümcek"], ["spider"]], Scorpiones: [["akrep"], ["scorpion"]], Decapoda: [["yengeç", "karides"], ["lobster", "crab", "shrimp"]],
  Cephalopoda: [["ahtapot", "mürekkep balığı"], ["octopus", "squid", "cephalopod"]], Gastropoda: [["salyangoz"], ["snail", "gastropod"]], Scyphozoa: [["denizanası"], ["jellyfish"]], Anthozoa: [["mercan", "resif"], ["coral"]], Asteroidea: [["deniz yıldızı"], ["sea star", "starfish"]], Echinoidea: [["deniz kestanesi"], ["sea urchin"]],
  Oligochaeta: [["solucan"], ["earthworm", "earth worm"]], Hirudinea: [["sülük"], ["leech", "leeches"]], Tardigrada: [["su ayısı"], ["tardigrade"]], Rotifera: [["tekerlekli hayvan"], ["rotifer"]],
  Pinopsida: [["orman", "ağaç"], ["tree", "forest"]], Fagales: [["orman", "ağaç"], ["tree", "forest"]], Sapindales: [["orman", "ağaç"], ["tree", "forest"]], Droseraceae: [["etçil bitki"], ["carnivorous plant"]],
  Cyanobacteria: [["bakteri"], ["cyanobacteria", "bacteria"]], Bacteria: [["bakteri"], ["bacteria"]], Viruses: [["virüs"], ["virus"]], Ciliophora: [["terliksi"], ["paramecium"]], Amoebozoa: [["amip"], ["amoeba"]], Chlorophyta: [["alg"], ["algae"]],
};
/** iNaturalist soyunda "Canis lupus" gibi tür adları vardır; cins adı ilk kelimedir. */
const groupWords = (lineage: string[]) => {
  for (let i = lineage.length - 1; i >= 0; i--) {
    const hit = GROUP_WORDS[lineage[i]] ?? GROUP_WORDS[lineage[i].split(" ")[0]];
    if (hit) return hit;
  }
  return [[], []] as [string[], string[]];
};

/** Hayvan adı geçen ama belgesel olmayan yüklemeler: haber, siyaset, dizi, çizgi film, tarif, av */
const NOISE = /vadisi|fragman|\bdizi|siyas|osmanli|ataturk|tarih|\bparti|\bakp|\bchp|mafya|teror|komedi|sarki|klip|\boyun|minecraft|roblox|\bgta|futbol|fenerbah|galatasar|besiktas|cizgi|cizilir|masal|tarif|yemek|burger|satilik|sinema|harun yahya|yaratil|allah|kuran|erdogan|avciligi|\bav video|gemisi|savasi gizli|yunus emre|deniz gezmis|cocuk|belgesel cekim|yaris|lise ogren|hayvanat bahcesine|kunefe|asker|sorunu|silah/;
const CONTEXT = /belgesel|vahsi yasam|vahsi doga|documentary|yasam savas|hayvanlar alemi/;

type Found = Omit<LibraryVideo, "classId">;
const found = (v: Omit<Found, "dbId" | "own" | "kind">): Found => ({ ...v, dbId: null, own: false, kind: "video" });

async function dailymotion(word: string): Promise<Found[]> {
  type R = { list: { id: string; title: string; duration: number; "owner.screenname": string; thumbnail_360_url: string; allow_embed: boolean }[] };
  const d = await getJson<R>(`https://api.dailymotion.com/videos?fields=id,title,duration,owner.screenname,thumbnail_360_url,allow_embed&limit=60&longer_than=5&languages=tr&search=${encodeURIComponent(`${word} belgesel`)}`);
  const named = trTest(word);
  return d.list
    .filter((v) => v.allow_embed && named(v.title) && CONTEXT.test(fold(v.title)) && !NOISE.test(fold(v.title)))
    .slice(0, 12)
    .map((v) => found({ provider: "dailymotion", id: v.id, title: v.title, channel: v["owner.screenname"], lang: "tr", duration: v.duration, thumb: v.thumbnail_360_url }));
}

/** Yalnızca eğitim filmi ve kamu arşivi koleksiyonları; telif sahibi belirsiz topluluk yüklemeleri aranmaz. */
const COLLECTIONS = "collection:(prelinger OR educationalfilms OR avgeeks OR wellcomefilm OR usgovfilms)";
const NATURE = "(biology OR zoology OR wildlife OR animal OR animals OR insects OR botany OR plants OR birds OR ecology OR mammals OR reptiles OR fish OR marine OR microbiology OR habitat OR species)";
async function archive(word: string): Promise<Found[]> {
  type R = { response: { docs: { identifier: string; title: string | string[]; year?: string | number }[] } };
  const q = `title:("${word}" OR "${word}s") AND mediatype:movies AND ${COLLECTIONS} AND (subject:${NATURE} OR description:${NATURE})`;
  const d = await getJson<R>(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=year&sort[]=downloads+desc&rows=30&output=json`);
  const named = enTest(word);
  return d.response.docs
    .map((x) => ({ ...x, title: Array.isArray(x.title) ? x.title[0] : x.title }))
    .filter((x) => named(x.title) && !/hearing|subcommittee|home movie|nebula|pulsar|apollo|army |troops|convention|newsreel|movietone|baseball|vietnam|parade|races?\b|\bwar\b|fishing|school|concert|\[/i.test(x.title))
    .slice(0, 8)
    .map((x) => found({ provider: "archive", id: x.identifier, title: x.title, channel: `Archive.org${x.year ? ` · ${x.year}` : ""}`, lang: "en", duration: null, thumb: `https://archive.org/services/img/${x.identifier}` }));
}

/** YouTube’un resmî arama servisi; anahtar yoksa atlanır. */
async function youtube(query: string): Promise<Found[]> {
  type R = { items: { id: { videoId?: string }; snippet: { title: string; channelTitle: string; thumbnails: { high?: { url: string }; medium?: { url: string } } } }[] };
  const d = await getJson<R>(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=20&safeSearch=strict&relevanceLanguage=tr&regionCode=TR&q=${encodeURIComponent(query)}&key=${process.env.YOUTUBE_API_KEY}`);
  const text = (s: string) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  return d.items.flatMap((i) =>
    i.id.videoId ? [found({ provider: "youtube", id: i.id.videoId, title: text(i.snippet.title), channel: text(i.snippet.channelTitle), lang: "bilinmiyor", duration: null, thumb: i.snippet.thumbnails.high?.url ?? i.snippet.thumbnails.medium?.url ?? null })] : [],
  );
}

/** Kaynakları ayrı ayrı sorar; biri düşse de ötekiler listelenir. Yalnızca başarılı yanıtlar saklanır. */
async function live(tr: string, en: string | null, classId: string): Promise<{ videos: LibraryVideo[]; sources: SourceState[] }> {
  const jobs: { provider: Provider; run: (() => Promise<Found[]>) | null }[] = [
    { provider: "youtube", run: process.env.YOUTUBE_API_KEY ? () => cached(`video-yt:${fold(tr)}`, 7 * DAY, () => youtube(`${tr} belgeseli`)) : null },
    { provider: "dailymotion", run: tr.length >= 2 ? () => cached(`video-dm3:${fold(tr)}`, 3 * DAY, () => dailymotion(tr)) : null },
    { provider: "archive", run: en && en.length >= 3 ? () => cached(`video-ia2:${fold(en)}`, 7 * DAY, () => archive(en)) : null },
  ];
  const results = await Promise.all(
    jobs.map(async ({ provider, run }) => {
      if (!run) return { list: [], source: { provider, state: provider === "youtube" ? ("anahtar-yok" as const) : ("ok" as const), count: 0 } };
      try {
        const list = await run();
        return { list, source: { provider, state: "ok" as const, count: list.length } };
      } catch (e) {
        console.error("video", provider, (e as Error).message);
        return { list: [], source: { provider, state: "hata" as const, count: 0 } };
      }
    }),
  );
  return { videos: results.flatMap((r) => r.list.map((v) => ({ ...v, classId }))), sources: results.map((r) => r.source) };
}

/** Aynı videoyu ve aynı başlığın kopya yüklemelerini teke indirir */
function unique(list: LibraryVideo[]) {
  const seen = new Set<string>();
  return list.filter((v) => {
    const keys = [`${v.provider}:${v.id}`, fold(v.title).replace(/[^a-z0-9]/g, "").slice(0, 45)];
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
}
const LANG_ORDER = { tr: 0, "tr-alt": 1, bilinmiyor: 2, en: 3 };

export async function searchVideos(q: string) {
  const r = await live(q, /[şğıöüç]/i.test(q) ? null : q, "genel");
  return { ...r, videos: unique(r.videos) };
}

async function englishName(latin: string) {
  const d = await cached<{ name: string | null }>(`ing-ad:${latin.toLowerCase()}`, 30 * DAY, async () => {
    const r = await getJson<{ results: { name: string; preferred_common_name?: string }[] }>(`https://api.inaturalist.org/v1/taxa?per_page=5&locale=en&q=${encodeURIComponent(latin)}`);
    return { name: r.results.find((t) => t.name.toLowerCase() === latin.toLowerCase())?.preferred_common_name ?? null };
  }).catch(() => ({ name: null }));
  return d.name;
}

/** Bir canlının adı geçen belgeseller: katalogdan ve açık arşivlerden canlı arama */
export async function speciesVideos(ref: { slug?: string; id?: number; latin?: string }, workspace: string | null): Promise<SpeciesVideos> {
  let title: string;
  let latin: string;
  let lineage: string[];
  if (ref.slug) {
    const o = seed.find((s) => s.slug === ref.slug);
    if (!o) throw new NotFound();
    [title, latin, lineage] = [o.name, o.latin, (lineages as Record<string, string[]>)[o.slug] ?? []];
  } else {
    const d = await dossier(ref.id ? { id: ref.id } : { latin: ref.latin });
    [title, latin, lineage] = [d.name ?? d.latin, d.latin, [...d.path.map((p) => p.latin), d.latin]];
  }
  const classId = classOfLineage(lineage);
  const english = await englishName(latin);
  const tr = title === latin ? "" : headNoun(title);
  const en = english ? english.toLowerCase().replace(/\(.*?\)/g, "").trim().split(/[\s-]+/).pop()!.replace(/([^s])s$/, "$1") : null;
  const [all, found] = await Promise.all([catalogue(workspace), live(tr, en, classId)]);
  const [groupTr, groupEn] = groupWords(lineage);
  /** Türkçe kelimeler Türkçe başlıklarda, İngilizceler İngilizce başlıklarda aranır ("at" ≠ "at work"). */
  const test = (trWords: string[], enWords: string[]) => {
    const [t, e] = [trWords.map(trTest), enWords.map(enTest)];
    return (v: LibraryVideo) => (v.lang === "en" ? e : v.lang === "bilinmiyor" ? [...t, ...e] : t).some((named) => named(v.title));
  };
  const inCatalogue = new Map(all.map((v) => [`${v.provider}:${v.id}`, v]));
  const byLang = (list: LibraryVideo[]) => list.map((v, i) => ({ v, i })).sort((a, b) => LANG_ORDER[a.v.lang] - LANG_ORDER[b.v.lang] || a.i - b.i).map((x) => x.v);
  const matches = unique([...all.filter(test(tr ? [tr] : [], en ? [en] : [])), ...found.videos.map((v) => inCatalogue.get(`${v.provider}:${v.id}`) ?? v)]);
  const have = new Set(matches.map((v) => `${v.provider}:${v.id}`));
  const kin = unique(all.filter((v) => (v.classId === classId || v.classId === "genel") && !have.has(`${v.provider}:${v.id}`) && test(groupTr, groupEn)(v)));
  return { title, latin, classId, matches: byLang(matches), kin: byLang(kin), sources: found.sources };
}

/* ---- Bağlantıyla ekleme ---- */
export function parseVideoUrl(raw: string): { provider: Provider; id: string; kind: "video" | "playlist" } | null {
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www|m|music|geo)\./, "");
  const parts = u.pathname.split("/").filter(Boolean);
  const ok = (id: string | null | undefined, re: RegExp) => (id && re.test(id) ? id : null);
  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "youtu.be") {
    const id = ok(host === "youtu.be" ? parts[0] : (u.searchParams.get("v") ?? (["shorts", "embed", "live"].includes(parts[0]) ? parts[1] : null)), /^[\w-]{11}$/);
    if (id) return { provider: "youtube", id, kind: "video" };
    const list = ok(u.searchParams.get("list"), /^[\w-]{12,64}$/);
    return list ? { provider: "youtube", id: list, kind: "playlist" } : null;
  }
  const id =
    host === "dailymotion.com" && parts[0] === "video" ? ok(parts[1], /^x[a-z0-9]{4,12}$/i)
    : host === "dai.ly" ? ok(parts[0], /^x[a-z0-9]{4,12}$/i)
    : host === "archive.org" && ["details", "embed"].includes(parts[0]) ? ok(parts[1], /^[\w.-]{3,120}$/)
    : host === "vimeo.com" ? ok(parts[0], /^\d{5,12}$/)
    : null;
  const provider = host === "archive.org" ? "archive" : host === "vimeo.com" ? "vimeo" : "dailymotion";
  return id ? { provider, id, kind: "video" } : null;
}

export class NotPlayable extends Error {}

/** Videonun var olduğunu ve gömülebildiğini kaynağın resmî servisinden doğrular. */
export async function describeVideo(v: NonNullable<ReturnType<typeof parseVideoUrl>>): Promise<{ title: string; channel: string; thumb: string | null; duration: number | null }> {
  const ask = (url: string) => fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20000), cache: "no-store" });
  if (v.provider === "archive") {
    const r = await ask(`https://archive.org/metadata/${v.id}`);
    const d = (await r.json()) as { metadata?: { title?: string | string[]; mediatype?: string }; is_dark?: boolean };
    if (!r.ok || !d.metadata || d.is_dark || d.metadata.mediatype !== "movies") throw new NotPlayable("Archive.org’da bu adreste oynatılabilir bir film yok.");
    return { title: [d.metadata.title ?? v.id].flat()[0], channel: "Archive.org", thumb: `https://archive.org/services/img/${v.id}`, duration: null };
  }
  const page =
    v.provider === "youtube" ? `https://www.youtube.com/${v.kind === "playlist" ? "playlist?list=" : "watch?v="}${v.id}`
    : v.provider === "vimeo" ? `https://vimeo.com/${v.id}`
    : `https://www.dailymotion.com/video/${v.id}`;
  const api = { youtube: "https://www.youtube.com/oembed?format=json&url=", vimeo: "https://vimeo.com/api/oembed.json?url=", dailymotion: "https://www.dailymotion.com/services/oembed?format=json&url=" }[v.provider];
  const r = await ask(api + encodeURIComponent(page));
  if (r.status === 401 || r.status === 403) throw new NotPlayable("Bu videonun sahibi başka sitelerde oynatılmasına izin vermiyor. Yalnızca kendi sayfasında izlenebilir.");
  if (r.status === 400 || r.status === 404) throw new NotPlayable("Video bulunamadı. Silinmiş ya da gizli olabilir.");
  if (!r.ok) throw new Error(`${v.provider} ${r.status}`);
  const d = (await r.json()) as { title?: string; author_name?: string; thumbnail_url?: string; duration?: number };
  return { title: d.title ?? "Adsız video", channel: d.author_name ?? "", thumb: v.provider === "youtube" && v.kind === "video" ? `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` : (d.thumbnail_url ?? null), duration: d.duration ?? null };
}
