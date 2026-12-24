import { beforeAll, describe, expect, it } from "vitest";

process.env.DATABASE_URL ??= "postgresql://test@localhost:5432/test";

type Auth = typeof import("./auth");
let auth: Auth;

beforeAll(async () => {
  auth = await import("./auth");
});

describe("parola özeti", () => {
  it("doğru parolayı doğrular, yanlışı reddeder", async () => {
    const hash = await auth.hashPassword("cok-gizli-123");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(hash).not.toContain("cok-gizli-123");
    await expect(auth.verifyPassword("cok-gizli-123", hash)).resolves.toBe(true);
    await expect(auth.verifyPassword("yanlis-parola", hash)).resolves.toBe(false);
  });

  it("aynı parola her seferinde farklı özet üretir", async () => {
    const a = await auth.hashPassword("ayni-parola-1");
    const b = await auth.hashPassword("ayni-parola-1");
    expect(a).not.toBe(b);
    await expect(auth.verifyPassword("ayni-parola-1", a)).resolves.toBe(true);
    await expect(auth.verifyPassword("ayni-parola-1", b)).resolves.toBe(true);
  });

  it("bozuk özeti hata fırlatmadan reddeder", async () => {
    await expect(auth.verifyPassword("herhangi-1", "bozuk")).resolves.toBe(false);
    await expect(auth.verifyPassword("herhangi-1", "")).resolves.toBe(false);
  });
});

describe("isSecureRequest", () => {
  it("iletilen https protokolünü Secure sayar", () => {
    const req = new Request("http://localhost:3000/api/auth/giris", { headers: { "x-forwarded-proto": "https" } });
    expect(auth.isSecureRequest(req)).toBe(true);
  });

  it("iletilen http protokolünü Secure saymaz", () => {
    const req = new Request("http://localhost:3000/api/auth/giris", { headers: { "x-forwarded-proto": "http" } });
    expect(auth.isSecureRequest(req)).toBe(false);
  });

  it("yerel geliştirmede Secure istemez", () => {
    const req = new Request("http://localhost:3000/api/auth/giris");
    expect(auth.isSecureRequest(req)).toBe(false);
  });
});

describe("çıkış çerezleri", () => {
  it("çıkış hem oturum hem misafir çerezini Max-Age=0 ile temizler", () => {
    const req = new Request("http://localhost:3000/api/auth/cikis");
    const oturum = auth.clearSessionCookie(req);
    const misafir = auth.clearGuestCookie(req);
    expect(oturum).toContain(`${auth.SESSION_COOKIE}=;`);
    expect(oturum).toContain("Max-Age=0");
    expect(misafir).toContain(`${auth.GUEST_COOKIE}=;`);
    expect(misafir).toContain("Max-Age=0");
    expect(misafir).toContain("HttpOnly");
  });

  it("kurulmuş misafir çerezi temizlenene dek guest=true döner; çıkış sonrası dönmez", () => {
    const req = new Request("http://localhost:3000/");
    expect(auth.guestCookie(req)).toContain(`${auth.GUEST_COOKIE}=1`);
    expect(auth.guestCookie(req)).toContain("Max-Age=");
    expect(auth.clearGuestCookie(req)).not.toContain("=1");
  });
});
