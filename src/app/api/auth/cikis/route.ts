import { clearGuestCookie, clearSessionCookie, destroySession } from "@/lib/auth";
import { cookieOf, SESSION_COOKIE } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Çıkış: oturumu veritabanından siler; hesap ve misafir çerezlerinin ikisini de temizler ki panel kimseyi sessizce geri almasın. */
export async function POST(req: Request) {
  await destroySession(cookieOf(req, SESSION_COOKIE)).catch(() => undefined);
  const res = Response.json({ ok: true });
  res.headers.append("set-cookie", clearSessionCookie(req));
  res.headers.append("set-cookie", clearGuestCookie(req));
  return res;
}
