import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, revokeOtherSessions, tooManyAttempts, verifyPassword } from "@/lib/auth";
import { body, cookieOf, ensureSeed, fail, SESSION_COOKIE, sessionUserOf, tokenHashOf } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Giriş yapmış kullanıcının şifresini değiştirir; diğer oturumları iptal eder, mevcut oturum sürer. */
export async function POST(req: Request) {
  const user = await sessionUserOf(req).catch(() => null);
  if (!user) return fail("Oturum gerekli.", 401);
  if (tooManyAttempts(`degistir:${user.id}`, 5)) return fail("Çok fazla deneme yapıldı. Bir süre sonra yeniden deneyin.", 429);
  const b = await body(req);
  const current = typeof b.currentPassword === "string" ? b.currentPassword : "";
  const next = typeof b.newPassword === "string" ? b.newPassword : "";
  if (next.length < 8) return fail("Yeni şifre en az 8 karakter olmalı.");
  if (next.length > 128 || current.length > 128) return fail("Şifre en fazla 128 karakter olabilir.");
  try {
    await ensureSeed();
    const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id));
    if (!row || !(await verifyPassword(current, row.passwordHash))) return fail("Mevcut şifre hatalı.", 401);
    await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, user.id));
    const token = cookieOf(req, SESSION_COOKIE);
    if (token) await revokeOtherSessions(user.id, tokenHashOf(token));
    return Response.json({ ok: true });
  } catch (e) {
    console.error("sifre-degistir", e);
    return fail("Sunucuya ulaşılamadı. Veritabanı bağlantısını ve DATABASE_URL ayarını denetleyin.", 503);
  }
}
