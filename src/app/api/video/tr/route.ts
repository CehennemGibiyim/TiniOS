import { fetchSubtitle, archiveFiles, parseSubtitle } from "@/lib/captions";
import { cached, NotFound, UA } from "@/lib/external";
import { proxied } from "@/lib/media-hosts";
import { translateCues, translatorName } from "@/lib/translate";

export const dynamic = "force-dynamic";

type Dub = {
  videoUrl: string;
  sourceLang: string;
  sourceAuto: boolean;
  translator: string;
  cues: { start: number; end: number; text: string; tr: string }[];
};

/** Çeviri uzun sürer; sürmekte olan işler burada tutulur, istemci yoklar. */
const jobs = new Map<string, Promise<Dub>>();

function build(id: string): Promise<Dub> {
  return cached(`tr-video:${id}`, 7 * 86400, async () => {
    const files = await archiveFiles(id);
    if (!files.video) throw new NotFound();
    if (!files.subtitle) throw new Error("Bu kayıtta altyazı dosyası yok. Sesten metne dönüştürme (konuşma tanıma) için bir anahtar gerekir; henüz bağlı değil.");
    const cues = parseSubtitle(await fetchSubtitle(id, files.subtitle.name));
    if (!cues.length) throw new Error("Altyazı dosyası okunamadı.");
    // Altyazı zaten Türkçeyse çevirmeye gerek yok
    const turkish = files.lang.startsWith("tr");
    const { tr, translator } = turkish
      ? { tr: cues.map((c) => c.text), translator: "anahtarsiz" }
      : await translateCues(`archive:${id}`, cues.map((c) => c.text), files.lang.slice(0, 2) || "en");
    return {
      videoUrl: proxied(`https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(files.video!)}`),
      sourceLang: files.lang || "en",
      sourceAuto: files.subtitle.auto,
      translator,
      cues: cues.map((c, i) => ({ start: c.start, end: c.end, text: c.text, tr: tr[i] ?? c.text })),
    };
  }).finally(() => jobs.delete(id));
}

/**
 * Bir videonun altyazısını Türkçeye çevirir. Yalnızca altyazı dosyası sunan kaynaklar desteklenir.
 * 200: hazır · 202: hâlâ çevriliyor, birkaç saniye sonra yeniden sorun · 4xx/5xx: açıklamalı hata.
 */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const provider = p.get("provider");
  const id = (p.get("id") ?? "").slice(0, 120);
  if (provider !== "archive" || !/^[\w.-]{3,120}$/.test(id)) {
    return Response.json(
      { error: "Bu kaynakta Türkçe seslendirme yapılamıyor: YouTube, Dailymotion ve Rutube videoların altyazısını ve sesini dış sitede tutar; buradan okunamaz. Archive.org videolarında çalışır." },
      { status: 422 },
    );
  }
  let job = jobs.get(id);
  if (!job) {
    job = build(id);
    jobs.set(id, job);
    job.catch(() => undefined);
  }
  const outcome = await Promise.race([job.then((d) => ({ ok: true as const, d })).catch((e: Error) => ({ ok: false as const, e })), new Promise<null>((r) => setTimeout(() => r(null), 8000))]);
  if (outcome === null) return Response.json({ status: "hazirlaniyor" }, { status: 202 });
  if (!outcome.ok) {
    const message = outcome.e instanceof NotFound ? "Bu video arşivde bulunamadı." : outcome.e.message;
    return Response.json({ error: message }, { status: outcome.e instanceof NotFound ? 404 : 422 });
  }
  return Response.json({ ...outcome.d, translatorNow: translatorName(), ua: UA ? undefined : undefined });
}
