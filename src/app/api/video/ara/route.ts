import { respond } from "@/lib/external";
import { searchVideos } from "@/lib/videos";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").replace(/[^\p{L}\p{N}\s'-]/gu, "").trim().slice(0, 60);
  if (q.length < 2) return Response.json({ videos: [], sources: [] });
  return respond(() => searchVideos(q));
}
