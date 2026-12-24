import { clientKey, createPasswordReset, findUserByEmail, normalizeEmail, tooManyAttempts } from "@/lib/auth";
import { body, ensureSeed, fail } from "@/lib/server";

export const dynamic = "force-dynamic";

const kacis = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Dış adres: vekil başlıklarına göre gerçek kökü kurar. */
function originOf(req: Request): string {
  const u = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") || u.host;
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || u.protocol.replace(":", "");
  return `${proto}://${host}`;
}

/**
 * Şifre sıfırlama isteği. Yanıt e-postanın kayıtlı olup olmamasına göre değişmez.
 * Bağlantı Resend ile gönderilir (RESEND_API_KEY); geliştirme ortamında konsola yazılır.
 */
export async function POST(req: Request) {
  const b = await body(req);
  const email = normalizeEmail(b.email);
  if (!email) return fail("Geçerli bir e-posta yazın.");
  if (tooManyAttempts(`unuttum:${clientKey(req)}:${email}`, 5)) return fail("Çok fazla deneme yapıldı. Bir süre sonra yeniden deneyin.", 429);
  try {
    await ensureSeed();
    const user = await findUserByEmail(email);
    const canSend = !!process.env.RESEND_API_KEY || process.env.NODE_ENV !== "production";
    if (user && canSend) {
      const token = await createPasswordReset(user.id);
      const link = `${originOf(req)}/giris?sifirla=${token}`;
      if (process.env.RESEND_API_KEY) {
        const from = process.env.AUTH_FROM_EMAIL || "TınıOS <onboarding@resend.dev>";
        const r = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
          body: JSON.stringify({
            from,
            to: [email],
            subject: "TınıOS şifre sıfırlama",
            text: `Merhaba ${user.name},\n\nŞifrenizi sıfırlamak için (1 saat geçerli):\n${link}\n\nBu isteği siz yapmadıysanız bu e-postayı yok sayın.`,
            html: `<p>Merhaba ${kacis(user.name)},</p><p>Şifrenizi sıfırlamak için (1 saat geçerli):</p><p><a href="${link}">Şifremi sıfırla</a></p><p>Bu isteği siz yapmadıysanız bu e-postayı yok sayın.</p>`,
          }),
          signal: AbortSignal.timeout(15000),
        }).catch(() => null);
        if (!r?.ok) console.error("sifremi-unuttum: Resend yanıt vermedi", r?.status);
      } else {
        // Geliştirmede posta servisi yerine bağlantı konsola yazılır (üretimde asla).
        console.log(`[geliştirme] Şifre sıfırlama bağlantısı (${email}): ${link}`);
      }
    } else if (user && !canSend) {
      console.error("sifremi-unuttum: RESEND_API_KEY tanımlı değil, e-posta gönderilemiyor");
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error("sifremi-unuttum", e);
    // Hesap bilgisi sızdırmamak için hata durumunda da aynı genel yanıtı veremeyiz ama kayıt hatasını gizlemeyelim:
    return fail("İstek alınamadı. Bir süre sonra yeniden deneyin.", 503);
  }
}
