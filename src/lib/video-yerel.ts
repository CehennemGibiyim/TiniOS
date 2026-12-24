import type { LibraryVideo, Provider, SourceState } from "./types";

export type Cue = { start: number; end: number; text: string };

/**
 * Belgesel arama ve Türkçe seslendirmenin tarayıcıdan doğrudan karşılığı.
 *
 * Sunuculu sürümde bu işi `src/lib/videos.ts`, `captions.ts` ve `translate.ts`
 * yapar. Statik sürümde sunucu olmadığından tarayıcı kaynaklara doğrudan gider:
 * Dailymotion ve Archive.org arama API'leri, Archive.org'un kendi altyazı
 * dosyası ve anahtarsız çeviri uçları (Google'ın ücretsiz ucu, olmazsa
 * MyMemory). YouTube araması resmî API anahtarı istediği için statikte
 * yapılamaz; kaynak durumu "anahtar-yok" olarak dürüstçe bildirilir
 * (sunuculu sürümde de anahtar yoksa aynısı olur).
 */

export class VideoHatasi extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "VideoHatasi";
    this.status = status;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getirJson<T>(url: string, timeout = 20000): Promise<T> {
  const r = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`${r.status}`);
  return (await r.json()) as T;
}
async function getirMetin(url: string, timeout = 30000): Promise<string> {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.text();
}

/* ---- Arama (sunuculu videos.ts ile aynı süzgeçler) ---- */
const fold = (s: string) => s.toLocaleLowerCase("tr").replace(/[ıîşğüûöçâ]/g, (c) => ({ "ı": "i", "î": "i", "ş": "s", "ğ": "g", "ü": "u", "û": "u", "ö": "o", "ç": "c", "â": "a" })[c]!);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
type Test = (title: string) => boolean;
const trTest = (stem: string): Test => {
  const make = (w: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(w)}(l[ae]r)?([ıiuü]|n?[ıiuü]n|s[ıiuü])?(?![\\p{L}\\p{N}])`, "u");
  const [exact, plain] = [make(stem.toLocaleLowerCase("tr")), make(fold(stem))];
  return (title) => {
    const low = title.toLocaleLowerCase("tr");
    return /[şğıöüç]/.test(low.replace(/ı/g, title.includes("ı") ? "ı" : "i")) ? exact.test(low) : plain.test(fold(title));
  };
};
const enTest = (word: string): Test => {
  const re = new RegExp(`(^|[^a-z0-9])${escapeRe(fold(word))}(e?s)?(?![a-z0-9])`);
  return (title) => re.test(fold(title));
};

const NOISE = /vadisi|fragman|\bdizi|siyas|osmanli|ataturk|tarih|\bparti|\bakp|\bchp|mafya|teror|komedi|sarki|klip|\boyun|minecraft|roblox|\bgta|futbol|fenerbah|galatasar|besiktas|cizgi|cizilir|masal|tarif|yemek|burger|satilik|sinema|harun yahya|yaratil|allah|kuran|erdogan|avciligi|\bav video|gemisi|savasi gizli|yunus emre|deniz gezmis|cocuk|belgesel cekim|yaris|lise ogren|hayvanat bahcesine|kunefe|asker|sorunu|silah/;
const CONTEXT = /belgesel|vahsi yasam|vahsi doga|documentary|yasam savas|hayvanlar alemi/;

type Found = Omit<LibraryVideo, "classId">;
const found = (v: Omit<Found, "dbId" | "own" | "kind">): Found => ({ ...v, dbId: null, own: false, kind: "video" });

async function dailymotionAra(word: string): Promise<Found[]> {
  type R = { list?: { id: string; title: string; duration: number; "owner.screenname": string; thumbnail_360_url: string; allow_embed: boolean }[] };
  const d = await getirJson<R>(`https://api.dailymotion.com/videos?fields=id,title,duration,owner.screenname,thumbnail_360_url,allow_embed&limit=60&longer_than=5&languages=tr&search=${encodeURIComponent(`${word} belgesel`)}`);
  const named = trTest(word);
  return (d.list ?? [])
    .filter((v) => v.allow_embed && named(v.title) && CONTEXT.test(fold(v.title)) && !NOISE.test(fold(v.title)))
    .slice(0, 12)
    .map((v) => found({ provider: "dailymotion", id: v.id, title: v.title, channel: v["owner.screenname"], lang: "tr", duration: v.duration, thumb: v.thumbnail_360_url }));
}

const COLLECTIONS = "collection:(prelinger OR educationalfilms OR avgeeks OR wellcomefilm OR usgovfilms)";
const NATURE = "(biology OR zoology OR wildlife OR animal OR animals OR insects OR botany OR plants OR birds OR ecology OR mammals OR reptiles OR fish OR marine OR microbiology OR habitat OR species)";
async function arsivAra(word: string): Promise<Found[]> {
  type R = { response?: { docs?: { identifier: string; title: string | string[]; year?: string | number }[] } };
  const q = `title:("${word}" OR "${word}s") AND mediatype:movies AND ${COLLECTIONS} AND (subject:${NATURE} OR description:${NATURE})`;
  const d = await getirJson<R>(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=year&sort[]=downloads+desc&rows=30&output=json`);
  const named = enTest(word);
  return (d.response?.docs ?? [])
    .map((x) => ({ ...x, title: Array.isArray(x.title) ? x.title[0] : x.title }))
    .filter((x) => named(x.title) && !/hearing|subcommittee|home movie|nebula|pulsar|apollo|army |troops|convention|newsreel|movietone|baseball|vietnam|parade|races?\b|\bwar\b|fishing|school|concert|\[/i.test(x.title))
    .slice(0, 8)
    .map((x) => found({ provider: "archive", id: x.identifier, title: x.title, channel: `Archive.org${x.year ? ` · ${x.year}` : ""}`, lang: "en", duration: null, thumb: `https://archive.org/services/img/${x.identifier}` }));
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

/**
 * Canlı video arama: Dailymotion (Türkçe) + Archive.org (İngilizce).
 * YouTube resmî anahtar ister; statikte "anahtar-yok" bildirilir.
 */
export async function videoAraYerel(q: string): Promise<{ videos: LibraryVideo[]; sources: SourceState[] }> {
  const jobs: { provider: Provider; run: (() => Promise<Found[]>) | null }[] = [
    { provider: "youtube", run: null },
    { provider: "dailymotion", run: q.length >= 2 ? () => dailymotionAra(q) : null },
    { provider: "archive", run: q.length >= 3 && !/[şğıöüç]/i.test(q) ? () => arsivAra(q) : null },
  ];
  const results = await Promise.all(
    jobs.map(async ({ provider, run }) => {
      if (!run) return { list: [] as Found[], source: { provider, state: provider === "youtube" ? ("anahtar-yok" as const) : ("ok" as const), count: 0 } };
      try {
        const list = await run();
        return { list, source: { provider, state: "ok" as const, count: list.length } };
      } catch {
        return { list: [] as Found[], source: { provider, state: "hata" as const, count: 0 } };
      }
    }),
  );
  const videos = unique(results.flatMap((r) => r.list.map((v) => ({ ...v, classId: "genel" }))));
  return { videos, sources: results.map((r) => r.source) };
}

/** Bağlantıyla eklenen videonun başlık/kanal/kapak bilgisini kaynaktan alır (başarısızsa null). */
export async function describeYerel(v: { provider: Provider; id: string; kind: "video" | "playlist" }): Promise<{ title: string; channel: string; thumb: string | null; duration: number | null } | null> {
  try {
    if (v.provider === "archive") {
      const d = await getirJson<{ metadata?: { title?: string | string[]; mediatype?: string }; is_dark?: boolean }>(`https://archive.org/metadata/${encodeURIComponent(v.id)}`);
      if (!d.metadata || d.is_dark || d.metadata.mediatype !== "movies") return null;
      return { title: [d.metadata.title ?? v.id].flat()[0], channel: "Archive.org", thumb: `https://archive.org/services/img/${v.id}`, duration: null };
    }
    const page =
      v.provider === "youtube" ? `https://www.youtube.com/${v.kind === "playlist" ? "playlist?list=" : "watch?v="}${v.id}`
      : v.provider === "vimeo" ? `https://vimeo.com/${v.id}`
      : `https://www.dailymotion.com/video/${v.id}`;
    const api = { youtube: "https://www.youtube.com/oembed?format=json&url=", vimeo: "https://vimeo.com/api/oembed.json?url=", dailymotion: "https://www.dailymotion.com/services/oembed?format=json&url=" }[v.provider];
    const d = await getirJson<{ title?: string; author_name?: string; thumbnail_url?: string; duration?: number }>(api + encodeURIComponent(page));
    return { title: d.title ?? "Adsız video", channel: d.author_name ?? "", thumb: v.provider === "youtube" && v.kind === "video" ? `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` : (d.thumbnail_url ?? null), duration: d.duration ?? null };
  } catch {
    return null;
  }
}

/* ---- Altyazı (captions.ts ile aynı çözümleme) ---- */
const stamp = (s: string) => {
  const p = s.replace(",", ".").split(":").map(Number);
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
};

/** SRT ve WebVTT biçimlerini okur; kaydırmalı otomatik altyazıların tekrarlarını eler. */
export function altyaziCoz(raw: string): Cue[] {
  const cues: Cue[] = [];
  for (const block of raw.replace(/\r/g, "").split(/\n\s*\n/)) {
    const lines = block.split("\n").filter(Boolean);
    const i = lines.findIndex((l) => l.includes("-->"));
    if (i < 0) continue;
    const m = lines[i].match(/((?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})/);
    if (!m) continue;
    const text = lines.slice(i + 1).join(" ").replace(/<[^>]+>/g, "").replace(/\{[^}]+\}/g, "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    const prev = cues[cues.length - 1];
    if (prev && (prev.text === text || prev.text.includes(text))) continue;
    cues.push({ start: stamp(m[1]), end: stamp(m[2]), text });
  }
  return cues;
}

type Meta = { files?: { name: string; size?: string; format?: string }[]; metadata?: { language?: string | string[] } };

/** Archive.org öğesinden altyazı ve oynatılabilir video dosyasını seçer. */
async function arsivDosyalari(id: string) {
  let m: Meta;
  try {
    m = await getirJson<Meta>(`https://archive.org/metadata/${encodeURIComponent(id)}`);
  } catch {
    throw new VideoHatasi(404, "Bu video arşivde bulunamadı.");
  }
  const files = m.files ?? [];
  const subs = files.filter((f) => /\.(srt|vtt)$/i.test(f.name));
  const sub = subs.find((f) => /\.srt$/i.test(f.name) && !/asr/i.test(f.name)) ?? subs.find((f) => /\.srt$/i.test(f.name)) ?? subs.find((f) => /\.vtt$/i.test(f.name));
  const videos = files
    .filter((f) => /\.(mp4|ogv|webm)$/i.test(f.name) && Number(f.size ?? 0) > 0 && Number(f.size) < 200_000_000)
    .sort((a, b) => Number(b.size) - Number(a.size));
  const lang = [m.metadata?.language ?? []].flat()[0]?.toString().toLowerCase() ?? "";
  return {
    subtitle: sub ? { name: sub.name, auto: /asr/i.test(sub.name) } : null,
    video: videos[0]?.name ?? null,
    lang,
  };
}

/* ---- Çeviri: önce Google'ın anahtarsız ucu, olmazsa MyMemory ---- */
async function googleTek(q: string, source: string): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${source}&tl=tr&dt=t&q=${encodeURIComponent(q)}`;
    const r = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20000) });
    if (r.status === 429) {
      await sleep(3000 * (attempt + 1));
      continue;
    }
    if (!r.ok) throw new Error(`Çeviri ${r.status}`);
    const d = (await r.json()) as [[string, string][]];
    return d[0].map((p) => p[0]).join("");
  }
  throw new Error("Çeviri hız sınırında");
}

async function myMemoryTek(t: string, source: string): Promise<string> {
  const q = t.length > 480 ? t.slice(0, 480) : t;
  const params = new URLSearchParams({ q, langpair: `${source}|tr` });
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(`https://api.mymemory.translated.net/get?${params}`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    const d = (await r.json()) as { responseStatus: number | string; responseData?: { translatedText: string } };
    if (String(d.responseStatus) === "429" || /QUOTA|LIMIT/i.test(d.responseData?.translatedText ?? "")) {
      throw new VideoHatasi(422, "Anahtarsız çeviri kotası doldu. Biraz sonra yeniden deneyin.");
    }
    return d.responseData?.translatedText || t;
  }
  return t;
}

async function partiCevir(batch: string[], source: string): Promise<string[]> {
  try {
    const joined = await googleTek(batch.join("\n"), source);
    const parts = joined.split("\n");
    if (parts.length === batch.length) return parts;
    const out: string[] = [];
    for (const t of batch) {
      out.push(await googleTek(t, source));
      await sleep(500);
    }
    return out;
  } catch (e) {
    if (e instanceof VideoHatasi) throw e;
    const out: string[] = [];
    for (const t of batch) {
      out.push(await myMemoryTek(t, source));
      await sleep(300);
    }
    return out;
  }
}

async function cevirYerel(texts: string[], source: string): Promise<string[]> {
  const out: string[] = [];
  let batch: string[] = [];
  let size = 0;
  const flush = async () => {
    if (!batch.length) return;
    out.push(...(await partiCevir(batch, source)));
    batch = [];
    size = 0;
    await sleep(800);
  };
  for (const t of texts) {
    if (batch.length >= 40 || size + t.length > 4000) await flush();
    batch.push(t);
    size += t.length;
  }
  await flush();
  return out;
}

/* Çeviri önbelleği: aynı altyazı ikinci kez çevrilmez (yalnızca bu cihazda) */
const CEVIRI_KEY = "tinios-altyazi-cevirileri";
type CeviriKayit = { at: number; tr: string[] };
function ceviriOku(): Record<string, CeviriKayit> {
  try {
    const v = JSON.parse(localStorage.getItem(CEVIRI_KEY) ?? "{}") as unknown;
    return v && typeof v === "object" ? (v as Record<string, CeviriKayit>) : {};
  } catch {
    return {};
  }
}
function ceviriYaz(id: string, tr: string[]) {
  try {
    const kayitlar = ceviriOku();
    kayitlar[id] = { at: Date.now(), tr };
    const anahtarlar = Object.keys(kayitlar).sort((a, b) => kayitlar[a].at - kayitlar[b].at);
    while (anahtarlar.length > 8) delete kayitlar[anahtarlar.shift()!];
    localStorage.setItem(CEVIRI_KEY, JSON.stringify(kayitlar));
  } catch {}
}

export type DubYerel = {
  videoUrl: string;
  sourceLang: string;
  sourceAuto: boolean;
  translator: string;
  translatorNow: string;
  cues: { start: number; end: number; text: string; tr: string }[];
};

/** Archive.org videosunun altyazısını alıp Türkçeye çevirir (tarayıcıdan doğrudan). */
export async function videoTrYerel(provider: string | null, idRaw: string): Promise<DubYerel> {
  const id = idRaw.slice(0, 120);
  if (provider !== "archive" || !/^[\w.-]{3,120}$/.test(id)) {
    throw new VideoHatasi(422, "Bu kaynakta Türkçe seslendirme yapılamıyor: YouTube, Dailymotion ve Rutube videoların altyazısını ve sesini dış sitede tutar; buradan okunamaz. Archive.org videolarında çalışır.");
  }
  const files = await arsivDosyalari(id);
  if (!files.video) throw new VideoHatasi(404, "Bu video arşivde bulunamadı.");
  if (!files.subtitle) throw new VideoHatasi(422, "Bu kayıtta altyazı dosyası yok. Sesten metne dönüştürme (konuşma tanıma) için bir anahtar gerekir; henüz bağlı değil.");
  let raw: string;
  try {
    raw = await getirMetin(`https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(files.subtitle.name)}`);
  } catch {
    throw new VideoHatasi(422, "Altyazı dosyası alınamadı.");
  }
  const cues = altyaziCoz(raw);
  if (!cues.length) throw new VideoHatasi(422, "Altyazı dosyası okunamadı.");
  const turkish = files.lang.startsWith("tr");
  let tr = ceviriOku()[id]?.tr;
  if (!turkish && (!tr || tr.length !== cues.length)) {
    tr = await cevirYerel(cues.map((c) => c.text), files.lang.slice(0, 2) || "en");
    if (cues.length <= 2000) ceviriYaz(id, tr);
  }
  const metinler = turkish ? cues.map((c) => c.text) : tr!;
  return {
    videoUrl: `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(files.video)}`,
    sourceLang: files.lang || "en",
    sourceAuto: files.subtitle.auto,
    translator: "anahtarsiz",
    translatorNow: "anahtarsiz",
    cues: cues.map((c, i) => ({ start: c.start, end: c.end, text: c.text, tr: metinler[i] ?? c.text })),
  };
}
