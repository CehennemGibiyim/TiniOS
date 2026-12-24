import { fail } from "@/lib/server";

type Hit = { id?: string; title?: string; journalTitle?: string; pubYear?: string; authorString?: string; doi?: string; source?: string; citedByCount?: number };

/** Europe PMC üzerinde türün akustik literatürünü canlı tarar. */
export async function GET(req: Request) {
  const latin = (new URL(req.url).searchParams.get("latin") ?? "").replace(/[^\p{L}\s.-]/gu, "").trim().slice(0, 80);
  if (latin.length < 3) return fail("Latince ad gerekli.");
  const any = (words: string[]) => `(${words.flatMap((w) => [`TITLE:${w}`, `ABSTRACT:${w}`]).join(" OR ")})`;
  const topic = any(["acoustic", "acoustics", "bioacoustic", "vocalization", "vocalizations", "vocalisation", "birdsong", "infrasound", "ultrasonic", "echolocation", "stridulation", '"calling song"', '"sound production"', '"acoustic communication"', '"fundamental frequency"', "vibration"]);
  const query = `${any([`"${latin}"`])} AND ${topic}`;
  try {
    const r = await fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=8&query=${encodeURIComponent(query)}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(String(r.status));
    const d = (await r.json()) as { hitCount?: number; resultList?: { result?: Hit[] } };
    return Response.json({
      total: d.hitCount ?? 0,
      items: (d.resultList?.result ?? []).map((h) => ({
        title: (h.title ?? "Başlıksız").replace(/<[^>]+>/g, "").replace(/&lt;[^&]*&gt;/g, ""),
        journal: h.journalTitle ?? "", year: h.pubYear ?? "", authors: (h.authorString ?? "").split(",")[0], cited: h.citedByCount ?? 0,
        url: h.doi ? `https://doi.org/${h.doi}` : `https://europepmc.org/article/${h.source}/${h.id}`,
      })),
    });
  } catch {
    return fail("Europe PMC şu anda yanıt vermiyor. Biraz sonra yeniden deneyin.", 502);
  }
}
