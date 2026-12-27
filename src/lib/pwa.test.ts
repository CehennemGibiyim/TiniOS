import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const pub = (f: string) => join(process.cwd(), "public", f);

describe("PWA varlıkları", () => {
  it("manifest geçerli JSON ve gerekli alanları taşır", () => {
    const m = JSON.parse(readFileSync(pub("manifest.webmanifest"), "utf8")) as {
      name?: string; short_name?: string; display?: string; start_url?: string;
      icons?: { src: string; sizes: string; type: string }[];
    };
    expect(m.name).toContain("TınıOS");
    expect(m.short_name).toBe("TınıOS");
    expect(m.display).toBe("standalone");
    expect(m.icons?.some((i) => i.sizes === "192x192")).toBe(true);
    expect(m.icons?.some((i) => i.sizes === "512x512")).toBe(true);
  });

  it("ikon dosyaları var ve PNG imzası taşıyor", () => {
    for (const f of ["icons/icon-192.png", "icons/icon-512.png"]) {
      expect(existsSync(pub(f)), f).toBe(true);
      const buf = readFileSync(pub(f));
      expect(buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(true);
    }
  });

  it("servis işçisi gezinmede ağ öncelikli çalışır ve /api/ atlar", () => {
    const sw = readFileSync(pub("sw.js"), "utf8");
    expect(sw).toContain('"/api/"');
    expect(sw).toContain("navigate");
    expect(sw).toContain("caches.open(CACHE)");
    expect(sw).toContain("skipWaiting");
  });

  it("servis işçisi bildirime dokununca odaklanır ve hedefe gider", () => {
    const sw = readFileSync(pub("sw.js"), "utf8");
    expect(sw).toContain("notificationclick");
    expect(sw).toContain("openWindow");
    expect(sw).toContain("navigate");
  });
});
