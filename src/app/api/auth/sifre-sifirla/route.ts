import { clientKey, consumePasswordReset, tooManyAttempts } from "@/lib/auth";
import { body, ensureSeed, fail } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Sıfırlama bağlantısındaki belirteçle yeni şifre belirler; bütün oturumlar düşer. */
export async function POST(req: Request) {
  const b = await body(req);
  const token = typeof b.token === "string" ? b.token : "";
  const password = typeof b.password === "string" ? b.password : "";
  if (password.length < 8) return fail("Şifre en az 8 karakter olmalı.");
  if (password.length > 128) return fail("Şifre en fazla 128 karakter olabilir.");
  if (tooManyAttempts(`sifirla:${clientKey(req)}`, 10)) return fail("Çok fazla deneme yapıldı. Bir süre sonra yeniden deneyin.", 429);
  try {
    await ensureSeed();
    const ok = await consumePasswordReset(token, password);
    if (!ok) return fail("Bağlantı geçersiz ya da süresi dolmuş. Yeni bir sıfırlama isteyin.", 400);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("sifre-sifirla", e);
    return fail("Sunucuya ulaşılamadı. Veritabanı bağlantısını ve DATABASE_URL ayarını denetleyin.", 503);
  }
}
