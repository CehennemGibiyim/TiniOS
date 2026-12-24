import { eq, lt } from "drizzle-orm";
import { db } from "@/db";
import { apiCache } from "@/db/schema";
import { ensureSeed } from "./server";

export const UA = "TiniOS/2.0 (educational bioacoustics app)";
export class NotFound extends Error {}
export class RateLimited extends Error {}
let coolUntil = 0;
let wikiCoolUntil = 0;

/** iNaturalist hız sınırı: kısa patlamaya izin, sürekli kullanımda dakikada ~55 istek. */
const RATE = 1100;
const BURST = 8;
let tokens = BURST;
let last = Date.now();
let gate: Promise<void> = Promise.resolve();
function wait() {
  gate = gate.then(async () => {
    const now = Date.now();
    tokens = Math.min(BURST, tokens + (now - last) / RATE);
    last = now;
    if (tokens < 1) {
      await new Promise((r) => setTimeout(r, (1 - tokens) * RATE));
      tokens = 1;
      last = Date.now();
    }
    tokens -= 1;
  });
  return gate;
}

let wikiGate: Promise<void> = Promise.resolve();
function wikiWait() {
  wikiGate = wikiGate.then(() => new Promise<void>((r) => setTimeout(r, 1200)));
  return wikiGate;
}

export async function getJson<T>(url: string): Promise<T> {
  const inat = url.startsWith("https://api.inaturalist.org/");
  const wiki = /^https:\/\/([a-z-]+\.)?(wikimedia|wikipedia)\.org\//.test(url);
  if (inat) {
    if (Date.now() < coolUntil) throw new RateLimited();
    await wait();
  } else if (wiki) {
    if (Date.now() < wikiCoolUntil) throw new RateLimited();
    await wikiWait();
  }
  const r = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(20000), cache: "no-store" });
  if (r.status === 429) {
    const retry = Math.max(30, Number(r.headers.get("retry-after")) || 0) * 1000;
    if (inat) coolUntil = Date.now() + retry;
    if (wiki) wikiCoolUntil = Date.now() + retry;
    throw new RateLimited();
  }
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.json() as Promise<T>;
}

/** Yanıtı veritabanında saklar; kaynak yanıt vermezse eski kopyayı döner. */
export async function cached<T>(key: string, ttlSeconds: number, make: () => Promise<T>): Promise<T> {
  await ensureSeed();
  const [row] = await db.select().from(apiCache).where(eq(apiCache.key, key));
  if (row && Date.now() - row.fetchedAt.getTime() < ttlSeconds * 1000) return row.value as T;
  try {
    const value = await make();
    const fetchedAt = new Date();
    // arada bir, bir aydan eski kayıtları temizle
    if (Math.random() < 0.02) await db.delete(apiCache).where(lt(apiCache.fetchedAt, new Date(Date.now() - 30 * 86_400_000)));
    await db.insert(apiCache).values({ key, value, fetchedAt }).onConflictDoUpdate({ target: apiCache.key, set: { value, fetchedAt } });
    return value;
  } catch (e) {
    if (row) return row.value as T;
    throw e;
  }
}

export async function respond<T>(work: () => Promise<T>) {
  try {
    return Response.json(await work());
  } catch (e) {
    if (e instanceof RateLimited) return Response.json({ error: "iNaturalist istek sınırına ulaşıldı. Bir dakika sonra yeniden deneyin." }, { status: 429 });
    if (e instanceof NotFound) return Response.json({ error: "Bu canlı küresel veri tabanlarında bulunamadı." }, { status: 404 });
    console.error(e);
    return Response.json({ error: "Küresel veri tabanı şu anda yanıt vermiyor. Biraz sonra yeniden deneyin." }, { status: 502 });
  }
}
