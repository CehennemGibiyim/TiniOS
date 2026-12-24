import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, findUserByEmail, hashPassword, migrateGuestWorkspace, normalizeEmail, publicUser, sessionCookie, tooManyAttempts, clientKey, clearGuestCookie } from "@/lib/auth";
import { body, ensureSeed, fail } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Kayıt: ad + e-posta + en az 8 karakter parola. Başarıda oturum açar. */
export async function POST(req: Request) {
  const b = await body(req);
  const name = typeof b.name === "string" ? b.name.trim().slice(0, 80) : "";
  const email = normalizeEmail(b.email);
  const password = typeof b.password === "string" ? b.password : "";
  if (name.length < 2) return fail("Adınız en az 2 karakter olmalı.");
  if (!email) return fail("Geçerli bir e-posta yazın.");
  if (password.length < 8) return fail("Şifre en az 8 karakter olmalı.");
  if (password.length > 128) return fail("Şifre en fazla 128 karakter olabilir.");
  if (tooManyAttempts(`kayit:${clientKey(req)}`, 10)) return fail("Çok fazla deneme yapıldı. Bir süre sonra yeniden deneyin.", 429);
  try {
    await ensureSeed();
    if (await findUserByEmail(email)) return fail("Bu e-posta ile zaten kayıt var. Giriş yapmayı deneyin.", 409);
    let user: { id: number; name: string; email: string };
    try {
      [user] = await db
        .insert(users)
        .values({ name, email, passwordHash: await hashPassword(password) })
        .returning({ id: users.id, name: users.name, email: users.email });
    } catch (e) {
      // Eşzamanlı iki kayıtta benzersizlik yarışını da aynı mesaja çevir
      if (/unique|23505/i.test(String((e as { cause?: { code?: string } }).cause?.code ?? e)))
        return fail("Bu e-posta ile zaten kayıt var. Giriş yapmayı deneyin.", 409);
      throw e;
    }
    if (typeof b.guestWorkspace === "string") await migrateGuestWorkspace(b.guestWorkspace, user.id);
    const token = await createSession(user.id, req.headers.get("user-agent"));
    const res = Response.json({ user: publicUser(user) }, { status: 201 });
    res.headers.set("set-cookie", sessionCookie(token, req));
    res.headers.append("set-cookie", clearGuestCookie(req)); // hesap girişi misafir kimliğini düşürür (veri migrateGuestWorkspace ile taşındı)
    return res;
  } catch (e) {
    console.error("kayit", e);
    return fail("Sunucuya ulaşılamadı. Veritabanı bağlantısını ve DATABASE_URL ayarını denetleyin.", 503);
  }
}
