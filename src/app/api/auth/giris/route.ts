import { clientKey, createSession, dummyPasswordHash, findUserByEmail, migrateGuestWorkspace, normalizeEmail, publicUser, sessionCookie, tooManyAttempts, verifyPassword, clearGuestCookie } from "@/lib/auth";
import { body, ensureSeed, fail } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Giriş: geçerliyse oturum çerezini kurar, misafir verisini hesaba taşır. */
export async function POST(req: Request) {
  const b = await body(req);
  const email = normalizeEmail(b.email);
  const password = typeof b.password === "string" ? b.password : "";
  if (!email || !password || password.length > 128) return fail("E-posta ya da şifre hatalı.", 401);
  if (tooManyAttempts(`giris:${clientKey(req)}:${email}`)) return fail("Çok fazla deneme yapıldı. Bir süre sonra yeniden deneyin.", 429);
  try {
    await ensureSeed();
    const user = await findUserByEmail(email);
    // Hesap yoksa da sahte özetle aynı işi yap: yanıt süresinden hesap varlığı anlaşılmasın.
    const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyPasswordHash()));
    if (!user || !ok) return fail("E-posta ya da şifre hatalı.", 401);
    if (typeof b.guestWorkspace === "string") await migrateGuestWorkspace(b.guestWorkspace, user.id);
    const token = await createSession(user.id, req.headers.get("user-agent"));
    const res = Response.json({ user: publicUser(user) });
    res.headers.set("set-cookie", sessionCookie(token, req));
    res.headers.append("set-cookie", clearGuestCookie(req)); // hesap girişi misafir kimliğini düşürür (veri migrateGuestWorkspace ile taşındı)
    return res;
  } catch (e) {
    console.error("giris", e);
    return fail("Sunucuya ulaşılamadı. Veritabanı bağlantısını ve DATABASE_URL ayarını denetleyin.", 503);
  }
}
