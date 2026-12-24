import { atlasValue } from "@/lib/atlas";
import { respond } from "@/lib/external";
import { dossier } from "@/lib/taxa";

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const id = Number(p.get("id"));
  const latin = (p.get("latin") ?? "").replace(/[^\p{L}\s.'×-]/gu, "").trim().slice(0, 100);
  const ref = Number.isInteger(id) && id > 0 ? { id } : latin.length >= 2 ? { latin } : null;
  if (!ref) return Response.json({ error: "Tür belirtilmedi." }, { status: 400 });
  return respond(async () => {
    const d = await dossier(ref);
    return { ...d, atlas: await atlasValue(d.id) };
  });
}
