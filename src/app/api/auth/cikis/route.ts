import { clearSessionCookie, destroySession } from "@/lib/auth";
import { cookieOf, SESSION_COOKIE } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Çıkış: oturumu veritabanından siler ve çerezi temizler. */
export async function POST(req: Request) {
  await destroySession(cookieOf(req, SESSION_COOKIE)).catch(() => undefined);
  const res = Response.json({ ok: true });
  res.headers.set("set-cookie", clearSessionCookie(req));
  return res;
}
