import { respond } from "@/lib/external";
import { workspaceOf } from "@/lib/server";
import { speciesVideos } from "@/lib/videos";

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const slug = p.get("slug");
  const id = Number(p.get("id"));
  const latin = (p.get("latin") ?? "").replace(/[^\p{L}\s.'×-]/gu, "").trim().slice(0, 100);
  const ref = slug && /^[a-z0-9-]{1,80}$/.test(slug) ? { slug } : Number.isInteger(id) && id > 0 ? { id } : latin.length >= 2 ? { latin } : null;
  if (!ref) return Response.json({ error: "Canlı belirtilmedi." }, { status: 400 });
  return respond(async () => speciesVideos(ref, await workspaceOf(req)));
}
