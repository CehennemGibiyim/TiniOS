import { UA } from "@/lib/external";
import { allowedMedia } from "@/lib/media-hosts";

const fail = (status: number) => Response.json({ error: "Dosya alınamadı." }, { status });

/** Tarayıcının doğrudan okuyamadığı açık lisanslı ses, fotoğraf ve videoları Range desteğiyle aktarır. */
export async function GET(req: Request) {
  let url = new URL(req.url).searchParams.get("u") ?? "";
  const range = req.headers.get("range");
  try {
    for (let hop = 0; hop < 4; hop++) {
      if (!allowedMedia(url)) return fail(400);
      const headers: Record<string, string> = { "user-agent": UA };
      if (range && /^bytes=\d*-\d*$/.test(range)) headers.range = range;
      const r = await fetch(url, {
        headers,
        redirect: "manual",
        signal: AbortSignal.timeout(30000),
        cache: "no-store",
      });
      const next = r.headers.get("location");
      if (r.status >= 300 && r.status < 400 && next) {
        url = new URL(next, url).href;
        continue;
      }
      const type = r.headers.get("content-type") ?? "";
      const length = Number(r.headers.get("content-length") ?? 0);
      const isMedia = /^(audio|image|video)\/|^application\/(ogg|octet-stream)/.test(type) && !type.includes("svg");
      if ((!r.ok && r.status !== 206) || !r.body) return fail(r.status === 416 ? 416 : 502);
      if (!isMedia) return fail(415);
      const maxBytes = type.startsWith("video/") ? 80_000_000 : 25_000_000;
      if (length > maxBytes) return fail(413);
      const outHeaders: Record<string, string> = {
        "content-type": type,
        "cache-control": "public, max-age=86400",
        "x-content-type-options": "nosniff",
        "accept-ranges": "bytes",
      };
      if (length) outHeaders["content-length"] = String(length);
      const contentRange = r.headers.get("content-range");
      if (contentRange) outHeaders["content-range"] = contentRange;
      return new Response(r.body, { status: r.status === 206 ? 206 : 200, headers: outHeaders });
    }
    return fail(502);
  } catch {
    return fail(502);
  }
}
