import { measuredCount } from "@/lib/atlas";
import { respond } from "@/lib/external";
import { stats } from "@/lib/taxa";

export const dynamic = "force-dynamic";

export async function GET() {
  return respond(async () => ({ ...(await stats()), measured: await measuredCount() }));
}
