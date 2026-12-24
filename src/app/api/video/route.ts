import { db } from "@/db";
import { videos } from "@/db/schema";
import { isDocClass } from "@/lib/doc-classes";
import { body, ensureSeed, fail, workspaceOf } from "@/lib/server";
import { catalogue, describeVideo, NotPlayable, parseVideoUrl, toVideo } from "@/lib/videos";
import type { VideoLang } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return Response.json(await catalogue(await workspaceOf(req)));
}

export async function POST(req: Request) {
  const ws = await workspaceOf(req);
  if (!ws) return fail("Çalışma alanı bulunamadı.");
  const b = await body(req);
  if (!isDocClass(b.classId)) return fail("Videonun sınıfını seçin.");
  const v = typeof b.url === "string" && b.url.length < 500 ? parseVideoUrl(b.url) : null;
  if (!v) return fail("Bağlantı tanınmadı. YouTube, Dailymotion, Vimeo ya da Archive.org video bağlantısı yapıştırın.");
  const lang = (["tr", "tr-alt", "en"] as VideoLang[]).find((l) => l === b.lang) ?? "bilinmiyor";
  try {
    const info = await describeVideo(v);
    await ensureSeed();
    const values = { workspace: ws, provider: v.provider, videoId: v.id, kind: v.kind, classId: b.classId, lang, ...info, title: info.title.slice(0, 300), channel: info.channel.slice(0, 120) };
    const [row] = await db.insert(videos).values(values).onConflictDoUpdate({ target: [videos.workspace, videos.provider, videos.videoId], set: { classId: b.classId, lang } }).returning();
    return Response.json(toVideo(row), { status: 201 });
  } catch (e) {
    if (e instanceof NotPlayable) return fail(e.message, 422);
    console.error(e);
    return fail("Video kaynağı yanıt vermedi. Biraz sonra yeniden deneyin.", 502);
  }
}
