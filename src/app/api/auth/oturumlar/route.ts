import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { body, cookieOf, ensureSeed, fail, SESSION_COOKIE, sessionUserOf, tokenHashOf } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Hesabın açık oturumları (cihaz bilgisiyle). Kimlik olarak belirteç özeti döner; düz belirteç asla dönmez. */
export async function GET(req: Request) {
  const user = await sessionUserOf(req).catch(() => null);
  if (!user) return fail("Oturum gerekli.", 401);
  await ensureSeed();
  const mine = tokenHashOf(cookieOf(req, SESSION_COOKIE) ?? "");
  const rows = await db
    .select({ id: sessions.tokenHash, userAgent: sessions.userAgent, createdAt: sessions.createdAt, expiresAt: sessions.expiresAt })
    .from(sessions)
    .where(eq(sessions.userId, user.id))
    .orderBy(desc(sessions.createdAt));
  return Response.json({
    sessions: rows.map((r) => ({ id: r.id, userAgent: r.userAgent, createdAt: r.createdAt, expiresAt: r.expiresAt, current: r.id === mine })),
  });
}

/** Başka bir oturumu iptal eder. Bu oturum ancak çıkışla kapanır. */
export async function POST(req: Request) {
  const user = await sessionUserOf(req).catch(() => null);
  if (!user) return fail("Oturum gerekli.", 401);
  const b = await body(req);
  const id = typeof b.id === "string" ? b.id : "";
  if (!/^[a-f0-9]{64}$/.test(id)) return fail("Oturum bulunamadı.", 404);
  if (id === tokenHashOf(cookieOf(req, SESSION_COOKIE) ?? "")) return fail("Bu oturumu kapatmak için çıkış yapın.", 400);
  await ensureSeed();
  await db.delete(sessions).where(and(eq(sessions.tokenHash, id), eq(sessions.userId, user.id)));
  return Response.json({ ok: true });
}
