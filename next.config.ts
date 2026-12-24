import type { NextConfig } from "next";

// Statik sürüm (GitHub Pages) `TINIOS_STATIK=1` ile derlenir; bkz. scripts/statik-build.mjs
// ve .github/workflows/pages.yml. Sunuculu sürümde bu ayarların hiçbiri etkili değildir.
const statik = process.env.TINIOS_STATIK === "1";
const basePath = (process.env.NEXT_PUBLIC_TINIOS_BASE ?? "").replace(/\/$/, "") || undefined;

const nextConfig: NextConfig = {
  ...(statik ? { output: "export" as const, images: { unoptimized: true } } : {}),
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
