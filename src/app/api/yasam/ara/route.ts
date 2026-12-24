import { withFreq } from "@/lib/atlas";
import { respond } from "@/lib/external";
import { searchTaxa } from "@/lib/taxa";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return Response.json([]);
  return respond(async () => withFreq(await searchTaxa(q)));
}
