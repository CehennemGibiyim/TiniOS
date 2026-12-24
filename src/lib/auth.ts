import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, inArray, lt, ne } from "drizzle-orm";
import { db } from "@/db";
import { journalFavorites, journalNotes, measurements, organisms, passwordResets, sessions, users, videos } from "@/db/schema";
import { GUEST_COOKIE, SESSION_COOKIE, guestWorkspaceOf, tokenHashOf, userWorkspace, type SessionUser } from "./server";

const scryptAsync = promisify(scrypt) as unknown as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number },
) => Promise<Buffer>;

/** Oturum süresi: 30 gün */
export const SESSION_SECONDS = 30 * 24 * 60 * 60;
/** Misafir çerezi uzun tutulur; misafir verisi tarayıcıda tanımlandığı için önemlidir. */
const GUEST_SECONDS = 180 * 24 * 60 * 60;

/**
 * Çerez Secure gönderilmeli mi? Vekil üzerinden geldiyse iletilen protokole,
 * yoksa üretim ortamı + yerel olmayan sunucuya bakılır.
 * (Düz HTTP üretimde Secure çerez tarayıcıya hiç gitmez; localhost istisnadır.)
 */
export function isSecureRequest(req?: Request): boolean {
  if (!req) return process.env.NODE_ENV === "production";
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  if (proto) return proto === "https";
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").toLowerCase();
  const local = /^(localhost|127\.|\[::1\])/.test(host);
  return (process.env.NODE_ENV === "production" && !local) || req.url.startsWith("https://");
}
const secureSuffix = (req?: Request) => (isSecureRequest(req) ? "; Secure" : "");

/** Belirtmek için Set-Cookie değeri üretir. */
export const sessionCookie = (token: string, req?: Request) =>
  `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secureSuffix(req)}`;
export const clearSessionCookie = (req?: Request) =>
  `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secureSuffix(req)}`;
export const guestCookie = (req?: Request) => `${GUEST_COOKIE}=1; HttpOnly; Path=/; SameSite=Lax; Max-Age=${GUEST_SECONDS}${secureSuffix(req)}`;
export const clearGuestCookie = (req?: Request) =>
  `${GUEST_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secureSuffix(req)}`;

export const publicUser = (u: SessionUser) => ({ id: u.id, name: u.name, email: u.email });

/**
 * Parolayı scrypt ile özetler: `scrypt$N$r$p$tuz$özet`.
 * Ayrı bir parola kitaplığına gerek yok; Node'un yerleşikinde kimlik doğrulama için yeterlidir.
 * (İleride argon2/bcrypt'e geçilirse bu iki fonksiyon tek yerden değişir.)
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    const [scheme, n, r, p, saltB64, keyB64] = stored.split("$");
    if (scheme !== "scrypt" || !saltB64 || !keyB64) return false;
    const expected = Buffer.from(keyB64, "base64");
    const key = await scryptAsync(password, Buffer.from(saltB64, "base64"), expected.length, {
      N: Number(n) || 16384,
      r: Number(r) || 8,
      p: Number(p) || 1,
    });
    return key.length === expected.length && timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

/** Var olmayan hesapta da aynı sürede dönülmesi için sahte özet (kullanıcı adı sızıntısını azaltır). */
let dummyHash: Promise<string> | null = null;
export const dummyPasswordHash = () => (dummyHash ??= hashPassword(randomBytes(18).toString("base64")));

/** Yeni oturum açar; süresi dolmuş oturumları da fırsat buldukça temizler. */
export async function createSession(userId: number, userAgent?: string | null): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({
    tokenHash: tokenHashOf(token),
    userId,
    userAgent: userAgent?.slice(0, 300) || null,
    expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000),
  });
  return token;
}

/** Belirli oturum dışında kullanıcının bütün oturumlarını iptal eder (şifre değişimi vb.). */
export async function revokeOtherSessions(userId: number, keepTokenHash: string): Promise<void> {
  await db.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.tokenHash, keepTokenHash)));
}

/** Şifre sıfırlama süresi: 1 saat */
export const RESET_SECONDS = 3600;

/** Yeni sıfırlama belirteci üretir (düz metni yalnızca çağıran e-postaya koyar); öncekileri düşürür. */
export async function createPasswordReset(userId: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.delete(passwordResets).where(eq(passwordResets.userId, userId));
  await db.delete(passwordResets).where(lt(passwordResets.expiresAt, new Date()));
  await db.insert(passwordResets).values({
    tokenHash: tokenHashOf(token),
    userId,
    expiresAt: new Date(Date.now() + RESET_SECONDS * 1000),
  });
  return token;
}

/**
 * Sıfırlama belirtecini tüketir: parola değişir, belirteç ve bütün oturumlar silinir.
 * Belirteç geçersiz/süresi dolmuşsa false döner.
 */
export async function consumePasswordReset(rawToken: string, newPassword: string): Promise<boolean> {
  if (!rawToken || rawToken.length < 32 || rawToken.length > 128) return false;
  const hash = tokenHashOf(rawToken);
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ userId: passwordResets.userId })
      .from(passwordResets)
      .where(and(eq(passwordResets.tokenHash, hash), gt(passwordResets.expiresAt, new Date())));
    if (!row) return false;
    await tx.update(users).set({ passwordHash: await hashPassword(newPassword) }).where(eq(users.id, row.userId));
    await tx.delete(passwordResets).where(eq(passwordResets.tokenHash, hash));
    await tx.delete(sessions).where(eq(sessions.userId, row.userId));
    return true;
  });
}

export async function destroySession(token: string | null | undefined): Promise<void> {
  if (!token) return;
  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHashOf(token)));
}

/**
 * Misafir olarak biriken not/favori/ölçüm/ek canlı/videoyu hesaba taşır.
 * Favorilerde aynı ref hesapta zaten varsa misafir satırı atılır (birincil anahtar çakışması).
 */
export async function migrateGuestWorkspace(guest: unknown, userId: number): Promise<void> {
  const from = guestWorkspaceOf(guest);
  const to = userWorkspace(userId);
  if (!from || from === to) return;
  await db.transaction(async (tx) => {
    // Favoride (workspace, ref) birincil anahtardır: hesapta zaten olan ref'in
    // misafir kopyası atılır, kalanlar taşınır.
    const [mine, theirs] = await Promise.all([
      tx.select({ ref: journalFavorites.ref }).from(journalFavorites).where(eq(journalFavorites.workspace, to)),
      tx.select({ ref: journalFavorites.ref }).from(journalFavorites).where(eq(journalFavorites.workspace, from)),
    ]);
    const clash = theirs.map((t) => t.ref).filter((ref) => mine.some((m) => m.ref === ref));
    if (clash.length)
      await tx.delete(journalFavorites).where(and(eq(journalFavorites.workspace, from), inArray(journalFavorites.ref, clash)));
    await tx.update(journalFavorites).set({ workspace: to }).where(eq(journalFavorites.workspace, from));
    await tx.update(journalNotes).set({ workspace: to }).where(eq(journalNotes.workspace, from));
    await tx.update(measurements).set({ workspace: to }).where(eq(measurements.workspace, from));
    await tx.update(organisms).set({ workspace: to }).where(eq(organisms.workspace, from));
    await tx.update(videos).set({ workspace: to }).where(eq(videos.workspace, from));
  });
}

/** E-postayı doğrular ve küçük harfe çevirir; geçersizse null. */
export function normalizeEmail(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const e = v.trim().toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : null;
}

export const findUserByEmail = async (email: string) => {
  const [u] = await db.select().from(users).where(eq(users.email, email));
  return u ?? null;
};

/** İstek adresi (varsa ilk vekil adresi) — hız sınırının anahtarı. */
export function clientKey(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "bilinmiyor";
}

/**
 * Basit bellek içi hız sınırı: aynı anahtarla kısa sürede çok deneme engellenir.
 * Çok sunuculu kurulumda paylaşılan bir depoya (Redis vb.) taşınmalıdır.
 */
const attempts = new Map<string, { n: number; reset: number }>();
export function tooManyAttempts(key: string, limit = 10, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const cur = attempts.get(key);
  if (!cur || cur.reset < now) {
    attempts.set(key, { n: 1, reset: now + windowMs });
    return false;
  }
  cur.n += 1;
  if (attempts.size > 1000) for (const [k, v] of attempts) if (v.reset < now) attempts.delete(k);
  return cur.n > limit;
}

export { GUEST_COOKIE, SESSION_COOKIE };
