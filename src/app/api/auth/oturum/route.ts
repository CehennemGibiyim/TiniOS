import { publicUser } from "@/lib/auth";
import { cookieOf, GUEST_COOKIE, sessionUserOf } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Geçerli oturum (varsa kullanıcı) ve misafir durumu. */
export async function GET(req: Request) {
  const user = await sessionUserOf(req).catch(() => null);
  return Response.json({ user: user ? publicUser(user) : null, guest: cookieOf(req, GUEST_COOKIE) === "1" });
}
