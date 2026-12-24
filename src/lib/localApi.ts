import { seed } from "@/data/species";
import lineageData from "@/data/lineage.json";
import { isDocClass, classOfLineage } from "./doc-classes";
import { GROUPS } from "./groups";
import { STATIK, STATIK_NOTU, yolda, yerelAnahtar, yerelOku } from "./mode";
import { makeSynth, PATTERNS } from "./synth";
import type { Favorite, LibraryVideo, Measurement, Note, Organism, Provider, SpeciesVideos, VideoLang } from "./types";
import { YasamHatasi, yasamAra, yasamDal, yasamIstatistik, yasamLiteratur, yasamTur } from "./yasam-yerel";
import { describeYerel, videoAraYerel, VideoHatasi, videoTrYerel } from "./video-yerel";
import { atlasGrubuYerel, atlasOlcuYerel, atlasSatirlariYerel } from "./atlas-yerel";
import { ATLAS_GROUPS } from "./groups";

/**
 * İstemci tarafı veri katmanı.
 *
 * Sunuculu sürümde bütün çağrılar `/api/...` uçlarına gider. Statik (GitHub Pages)
 * sürümde sunucu yoktur: çekirdek arşiv gömülü tohumdan gelir, kişisel kayıtlar
 * (not/favori/ölçüm/eklenen canlı ve video) localStorage'da tutulur. Yaşam Ağacı
 * ve literatür uçları (yasam/*, istatistik, literature) sunucusuz da çalışır:
 * tarayıcı, CORS'a açık herkese açık API'lere (iNaturalist, GBIF, Wikipedia,
 * Europe PMC) doğrudan gider (bkz. ./yasam-yerel). Atlas ölçümü de tarayıcıda
 * yapılır ve yerel depoya yazılır; canlı video arama ile altyazı çevirisi de
 * kaynaklara doğrudan gider (bkz. ./video-yerel, ./atlas-yerel). Yalnızca
 * gerçek hesap uçları gibi sunucuya bağlı kalanlar 503 döner. Çağıran kod iki
 * sürümde de aynı `Response` nesnesini görür.
 */

// Kişisel kayıt anahtarları oturum sahibinin kapsamını taşır (bkz. mode.yerelAnahtar):
// iki hesap aynı tarayıcıda kendi not/favori/ölçüm/videolarını görür, birbirininkini değil.
const K = {
  get notes() { return yerelAnahtar("tinios-yerel-notlar"); },
  get favorites() { return yerelAnahtar("tinios-yerel-favoriler"); },
  get measurements() { return yerelAnahtar("tinios-yerel-olcumler"); },
  get organisms() { return yerelAnahtar("tinios-yerel-canlilar"); },
  get videos() { return yerelAnahtar("tinios-yerel-videolar"); },
};

function oku<T>(key: string): T[] {
  try {
    const v = JSON.parse(yerelOku(key) ?? "[]") as unknown;
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}
function yaz(key: string, v: unknown[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
}

/** Gömülü çekirdek arşiv (sıra, sunucudaki tohumlama sırasıyla aynıdır). */
export const cekirdekCanlilar: Organism[] = seed.map((o, i) => ({ ...o, id: i + 1, own: false }));

export function yerelCanlilar(): Organism[] {
  return oku<Organism>(K.organisms);
}
export const tumCanlilar = (): Organism[] => [...cekirdekCanlilar, ...yerelCanlilar()];

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
const hata = (error: string, status = 400) => json({ error }, status);

function govde(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== "string") return {};
  try {
    const v = JSON.parse(init.body) as unknown;
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
const metin = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/* Bağlantı çözümleme: sunucudaki karşılığının (src/lib/videos.ts) tarayıcı sürümü; başlık kanalı bilinemez. */
function parseVideoUrl(raw: string): { provider: Provider; id: string; kind: "video" | "playlist" } | null {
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

async function katalog(): Promise<LibraryVideo[]> {
  const seedMod = (await import("@/data/videos.json")) as unknown as {
    default: { provider: Provider; id: string; kind: "video" | "playlist"; class: string; title: string; channel: string; lang: VideoLang; duration: number | null; thumb: string | null }[];
  };
  const cekirdek: LibraryVideo[] = seedMod.default.map((v, i) => ({
    dbId: -(i + 1),
    provider: v.provider,
    id: v.id,
    kind: v.kind,
    classId: v.class,
    title: v.title,
    channel: v.channel,
    lang: v.lang,
    duration: v.duration,
    thumb: v.thumb,
    own: false,
  }));
  return [...cekirdek, ...oku<LibraryVideo>(K.videos)];
}

const norm = (s: string) => s.toLocaleLowerCase("tr");

async function canliVideolari(q: URLSearchParams): Promise<Response> {
  const slug = q.get("slug");
  const latinQ = q.get("latin") ?? "";
  const o = slug ? tumCanlilar().find((x) => x.slug === slug) : tumCanlilar().find((x) => norm(x.latin) === norm(latinQ));
  const lineage = o ? (((lineageData as unknown as Record<string, string[]>)[o.slug]) ?? []) : [];
  const classId = classOfLineage(lineage);
  const all = await katalog();
  const ad = o ? norm(o.name.split(" (")[0]) : norm(latinQ);
  const eslesir = (v: LibraryVideo) => ad.length >= 3 && norm(`${v.title} ${v.channel}`).includes(ad);
  const matches = all.filter(eslesir);
  const kin = all.filter((v) => !eslesir(v) && v.classId === classId);
  const sources = (["youtube", "dailymotion", "archive", "vimeo"] as Provider[]).map((provider) => ({
    provider,
    state: "ok" as const,
    count: matches.filter((v) => v.provider === provider).length,
  }));
  const data: SpeciesVideos = { title: o?.name ?? latinQ ?? slug ?? "Canlı", latin: o?.latin ?? latinQ, classId, matches, kin, sources };
  return json(data);
}

/** Dış API hatalarını sunucudaki `respond()` ile aynı gövdeye çevirir. */
async function yasamYanıt(make: () => Promise<unknown>): Promise<Response> {
  try {
    return json(await make());
  } catch (e) {
    if (e instanceof YasamHatasi || e instanceof VideoHatasi) return hata(e.message, e.status);
    if ((e as Error)?.name === "AbortError") throw e;
    return hata("Küresel veri tabanlarına ulaşılamadı. Bağlantınızı kontrol edip yeniden deneyin.", 502);
  }
}

async function yerelYanıt(url: string, init?: RequestInit): Promise<Response> {
  const u = new URL(url, "http://yerel");
  const p = u.pathname.replace(new RegExp(`^${yolda("/")}`), "/");
  const yol = p.startsWith("/") ? p : `/${p}`;
  const method = (init?.method ?? "GET").toUpperCase();
  const b = govde(init);
  let m: RegExpMatchArray | null;

  if (yol === "/api/workspace" && method === "GET") {
    return json({
      organisms: tumCanlilar(),
      notes: oku<Note>(K.notes),
      favorites: oku<Favorite>(K.favorites),
      measurements: oku<Measurement>(K.measurements),
    });
  }
  if (yol === "/api/favorites" && method === "PUT") {
    const ref = metin(b.ref, 200);
    if (!ref) return hata("Canlı bulunamadı.", 404);
    const list = oku<Favorite>(K.favorites).filter((f) => f.ref !== ref);
    if (b.on === true) {
      const thumb = metin(b.thumb, 800_000);
      list.unshift({ ref, label: metin(b.label, 120) || ref, latin: metin(b.latin, 120), thumb: /^(https:\/\/|\/canlilar\/|data:image\/|\/TiniOS\/canlilar\/)/.test(thumb) ? thumb : null });
    }
    yaz(K.favorites, list);
    return json({ ok: true });
  }
  if (yol === "/api/notes" && method === "POST") {
    const note: Note = {
      id: Date.now(),
      ref: metin(b.ref, 200),
      label: metin(b.label, 120),
      body: metin(b.body, 2000),
      createdAt: new Date().toISOString(),
    };
    if (!note.ref || !note.body) return hata("Not okunamadı.");
    const list = [note, ...oku<Note>(K.notes)];
    yaz(K.notes, list);
    return json(note, 201);
  }
  if ((m = yol.match(/^\/api\/notes\/(\d+)$/)) && method === "DELETE") {
    yaz(K.notes, oku<Note>(K.notes).filter((n) => n.id !== Number(m![1])));
    return json({ ok: true });
  }
  if (yol === "/api/measurements" && method === "POST") {
    const olcum: Measurement = {
      id: Date.now(),
      ref: typeof b.ref === "string" ? b.ref : null,
      label: metin(b.label, 120),
      peak: Number(b.peak),
      low: Number(b.low),
      high: Number(b.high),
      source: (["mikrofon", "dosya", "kayit"] as const).find((s) => s === b.source) ?? "dosya",
      spectrum: Array.isArray(b.spectrum) ? (b.spectrum as number[]).slice(0, 128) : [],
      createdAt: new Date().toISOString(),
    };
    yaz(K.measurements, [olcum, ...oku<Measurement>(K.measurements)]);
    return json(olcum, 201);
  }
  if ((m = yol.match(/^\/api\/measurements\/(\d+)$/)) && method === "DELETE") {
    yaz(K.measurements, oku<Measurement>(K.measurements).filter((n) => n.id !== Number(m![1])));
    return json({ ok: true });
  }
  if (yol === "/api/organisms" && method === "POST") {
    const s = (k: string, n: number) => metin(b[k], n);
    const [min, peak, max] = [Number(b.min), Number(b.peak), Number(b.max)];
    const duzen = PATTERNS.find((x) => x.id === b.pattern)?.id ?? "surekli";
    const grup = (GROUPS as readonly string[]).find((g) => g === b.group) ?? GROUPS[0];
    const imageRaw = typeof b.image === "string" ? b.image : "";
    const image = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(imageRaw) && imageRaw.length <= 700_000 ? imageRaw : null;
    const mevcut = yerelCanlilar();
    const who = s("who", 100);
    const o: Organism = {
      id: mevcut.reduce((mx, x) => Math.max(mx, x.id), 10000) + 1,
      slug: `ozel-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
      own: true,
      name: s("name", 80) || "Adsız canlı",
      latin: s("latin", 100),
      group: grup,
      signal: peak > 20000 ? "ultrases" : "ses",
      band: false,
      basis: "",
      habitat: s("habitat", 80) || "Belirtilmedi",
      min, peak, max,
      origin: s("origin", 600) || "Belirtilmedi.",
      purpose: s("purpose", 600) || "Belirtilmedi.",
      humanLevel: Number(b.humanLevel) || 0,
      humanPath: Number(b.humanLevel) === 0 ? "yok" : "doğrudan",
      humanTitle: Number(b.humanLevel) === 0 ? "Kanıtlanmış bir faydası yok" : "Sizin değerlendirmeniz",
      humanText: s("humanText", 800) || "Açıklama eklenmedi.",
      affected: who ? [{ who, effect: "fayda", text: s("whoText", 400) || "Açıklama eklenmedi." }] : [],
      sources: s("sourceUrl", 500) ? [{ title: s("sourceTitle", 200) || s("sourceUrl", 500), url: s("sourceUrl", 500) }] : [],
      synth: makeSynth(duzen, min, peak, max),
      recording: null,
      image,
      thumb: image,
      imageCredit: null,
      imagePage: null,
    };
    yaz(K.organisms, [...mevcut, o]);
    return json(o, 201);
  }
  if ((m = yol.match(/^\/api\/organisms\/(\d+)$/)) && method === "DELETE") {
    const list = yerelCanlilar();
    const giden = list.find((x) => x.id === Number(m![1]));
    if (!giden) return hata("Yalnızca kendi eklediğiniz canlıyı silebilirsiniz.", 404);
    yaz(K.organisms, list.filter((x) => x.id !== giden.id));
    yaz(K.notes, oku<Note>(K.notes).filter((n) => n.ref !== `o:${giden.slug}`));
    yaz(K.favorites, oku<Favorite>(K.favorites).filter((n) => n.ref !== `o:${giden.slug}`));
    return json({ ok: true });
  }
  if (yol === "/api/video" && method === "GET") return json(await katalog());
  if (yol === "/api/video" && method === "POST") {
    if (!isDocClass(b.classId)) return hata("Videonun sınıfını seçin.");
    const v = typeof b.url === "string" && b.url.length < 500 ? parseVideoUrl(b.url) : null;
    if (!v) return hata("Bağlantı tanınmadı. YouTube, Dailymotion, Vimeo ya da Archive.org video bağlantısı yapıştırın.");
    const lang = (["tr", "tr-alt", "en"] as const).find((l) => l === b.lang) ?? "bilinmiyor";
    const list = oku<LibraryVideo>(K.videos);
    // Başlık/kanal/kapak bilgisi kaynaktan alınır (sunucudaki describeVideo karşılığı; başarısızsa yedek kalır).
    const bilgi = await describeYerel(v).catch(() => null);
    const video: LibraryVideo = {
      dbId: list.reduce<number>((mx, x) => Math.max(mx, x.dbId ?? 0), 10000) + 1,
      provider: v.provider,
      id: v.id,
      kind: v.kind,
      classId: b.classId,
      title: bilgi?.title ?? `Bağlantı videosu (${v.id})`,
      channel: bilgi?.channel || (v.provider === "archive" ? "Archive.org" : v.provider),
      lang: lang as VideoLang,
      duration: bilgi?.duration ?? null,
      thumb: bilgi?.thumb ?? (v.provider === "youtube" && v.kind === "video" ? `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` : v.provider === "archive" ? `https://archive.org/services/img/${v.id}` : null),
      own: true,
    };
    yaz(K.videos, [video, ...list]);
    return json(video, 201);
  }
  if ((m = yol.match(/^\/api\/video\/(\d+)$/)) && method === "DELETE") {
    yaz(K.videos, oku<LibraryVideo>(K.videos).filter((v) => v.dbId !== Number(m![1])));
    return json({ ok: true });
  }
  if (yol === "/api/video/canli" && method === "GET") return canliVideolari(u.searchParams);
  if (yol === "/api/video/ara" && method === "GET") {
    const q = (u.searchParams.get("q") ?? "").replace(/[^\p{L}\p{N}\s'-]/gu, "").trim().slice(0, 60);
    if (q.length < 2) return json({ videos: [], sources: [] });
    return yasamYanıt(async () => videoAraYerel(q));
  }
  if (yol === "/api/video/tr" && method === "GET") {
    return yasamYanıt(async () => videoTrYerel(u.searchParams.get("provider"), u.searchParams.get("id") ?? ""));
  }
  if (yol === "/api/atlas" && method === "GET") {
    const group = ATLAS_GROUPS.find((g) => g.id === Number(u.searchParams.get("group")));
    if (group) return yasamYanıt(async () => atlasGrubuYerel(group.id, u.searchParams.get("page")));
    return yasamYanıt(async () => ({ rows: await atlasSatirlariYerel() }));
  }
  if (yol === "/api/atlas" && method === "POST") {
    return yasamYanıt(async () => atlasOlcuYerel({ taxonId: b.taxonId, group: b.group, page: b.page }));
  }
  /* Yaşam Ağacı ve literatür: tarayıcıdan doğrudan herkese açık API'lere (sunucusuz). */
  if (yol === "/api/yasam/dal" && method === "GET") {
    const id = Number(u.searchParams.get("id"));
    if (!Number.isInteger(id) || id < 1) return hata("Geçersiz dal.", 400);
    return yasamYanıt(async () => yasamDal(id, init?.signal));
  }
  if (yol === "/api/yasam/ara" && method === "GET") {
    const q = (u.searchParams.get("q") ?? "").trim().slice(0, 80);
    if (q.length < 2) return json([]);
    return yasamYanıt(async () => yasamAra(q, init?.signal));
  }
  if (yol === "/api/yasam/tur" && method === "GET") {
    const id = Number(u.searchParams.get("id"));
    const latin = (u.searchParams.get("latin") ?? "").replace(/[^\p{L}\s.'×-]/gu, "").trim().slice(0, 100);
    const ref = Number.isInteger(id) && id > 0 ? { id } : latin.length >= 2 ? { latin } : null;
    if (!ref) return hata("Tür belirtilmedi.", 400);
    return yasamYanıt(async () => yasamTur(ref, init?.signal));
  }
  if (yol === "/api/istatistik" && method === "GET") {
    return yasamYanıt(async () => yasamIstatistik(init?.signal));
  }
  if (yol === "/api/literature" && method === "GET") {
    return yasamYanıt(async () => yasamLiteratur(u.searchParams.get("latin") ?? "", init?.signal));
  }
  return hata(STATIK_NOTU, 503);
}

/**
 * Uygulamanın bütün `/api/...` çağrıları buradan geçer.
 * Sunuculu sürümde alt yola göreli gerçek isteğe, statik sürümde yerel karşılığa gider.
 */
export function apiFetch(url: string, init?: RequestInit): Promise<Response> {
  if (STATIK) return yerelYanıt(url, init);
  return fetch(yolda(url), init);
}
