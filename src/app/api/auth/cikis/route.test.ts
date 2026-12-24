import { beforeAll, describe, expect, it } from "vitest";

process.env.DATABASE_URL ??= "postgresql://test@localhost:5432/test";

type Route = typeof import("./route");
let POST: Route["POST"];

beforeAll(async () => {
  ({ POST } = await import("./route"));
});

describe("POST /api/auth/cikis", () => {
  it("hem oturum hem misafir çerezini temizler (panel kimseyi geri almaz)", async () => {
    const req = new Request("http://localhost:3000/api/auth/cikis", {
      method: "POST",
      headers: { cookie: "tinios-oturum=ornek-belirtec; tinios-misafir=1" },
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const cookies = res.headers.getSetCookie();
    expect(cookies.some((c) => c.startsWith("tinios-oturum=;") && c.includes("Max-Age=0"))).toBe(true);
    expect(cookies.some((c) => c.startsWith("tinios-misafir=;") && c.includes("Max-Age=0"))).toBe(true);
    await expect(res.json()).resolves.toMatchObject({ ok: true });
  });
});
