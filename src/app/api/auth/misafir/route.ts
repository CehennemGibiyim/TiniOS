import { guestCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Misafir sürümü: hesap açmadan gezmeyi sağlayan çerezi kurar. */
export async function POST(req: Request) {
  const res = Response.json({ guest: true });
  res.headers.set("set-cookie", guestCookie(req));
  return res;
}
