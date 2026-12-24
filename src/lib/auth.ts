import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, inArray, lt } from "drizzle-orm";
import { db } from "@/db";
import { journalFavorites, journalNotes, measurements, organisms, sessions, users, videos } from "@/db/schema";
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

const secure = () => (process.env.NODE_ENV === "production" ? "; Secure" : "");

/** Belirtmek için Set-Cookie değeri üretir. */
export const sessionCookie = (token: string) =>
  `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secure()}`;
export const clearSessionCookie = () =>
  `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure()}`;
export const guestCookie = () => `${GUEST_COOKIE}=1; HttpOnly; Path=/; SameSite=Lax; Max-Age=${GUEST_SECONDS}${secure()}`;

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
export async function createSession(userId: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({
    tokenHash: tokenHashOf(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000),
  });
  return token;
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

/** Açık yönlendirme (open redirect) engeli: yalnızca site içi yollar kabul edilir. */
export function safeNext(v: unknown): string {
  if (typeof v !== "string") return "/";
  const s = v.trim();
  return s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") ? s : "/";
}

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
