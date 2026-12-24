#!/usr/bin/env node
/**
 * GitHub Pages için statik derleme hazırlar (`out/` klasörüne).
 *
 * Sunucu uçları (`src/app/api`) statik dışa aktarımda desteklenmediğinden
 * derleme süresince geçici olarak kenara alınır ve derleme bitince geri konur.
 * İstemci kodu statik modda yerel karşılıkları kullanır (bkz. src/lib/localApi.ts).
 *
 * Kullanım: npm run build:statik
 * Alt yol:  NEXT_PUBLIC_TINIOS_BASE=/TiniOS npm run build:statik   (varsayılan: /TiniOS)
 */
import { existsSync, renameSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";

const apiDir = "src/app/api";
const yedek = ".statik-api-yedek";
if (!existsSync(apiDir)) {
  console.error(`Beklenen klasör yok: ${apiDir}`);
  process.exit(1);
}
if (existsSync(yedek)) {
  console.error(`Yedek zaten var (${yedek}). Önceki yarıda kalan derlemeyi temizleyin.`);
  process.exit(1);
}

renameSync(apiDir, yedek);
let status = 1;
try {
  const env = {
    ...process.env,
    TINIOS_STATIK: "1",
    NEXT_PUBLIC_TINIOS_STATIK: "1",
    NEXT_PUBLIC_TINIOS_BASE: process.env.NEXT_PUBLIC_TINIOS_BASE ?? "/TiniOS",
    DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://ci@localhost:5432/ci",
  };
  console.log("Statik derleme: sunucu uçları geçici kaldırıldı, TINIOS_STATIK=1");
  const r = spawnSync("npx", ["next", "build"], { stdio: "inherit", env });
  status = r.status ?? 1;
} finally {
  if (existsSync(yedek) && !existsSync(apiDir)) renameSync(yedek, apiDir);
  else if (existsSync(yedek)) rmSync(yedek, { recursive: true, force: true });
  console.log("Sunucu uçları geri kondu.");
}
process.exit(status);
