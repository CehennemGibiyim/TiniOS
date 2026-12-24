import { withFreq } from "@/lib/atlas";
import { respond } from "@/lib/external";
import { branch } from "@/lib/taxa";

export async function GET(req: Request) {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id < 1) return Response.json({ error: "Geçersiz dal." }, { status: 400 });
  return respond(async () => {
    const b = await branch(id);
    const [children, sounds] = await Promise.all([withFreq(b.children), withFreq(b.sounds)]);
    return { ...b, children, sounds };
  });
}
