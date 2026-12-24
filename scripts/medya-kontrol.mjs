#!/usr/bin/env node
/**
 * Kodun başvurduğu yerel medya dosyalarının (/canlilar/, /ses/, /duvar/)
 * diskte gerçekten olup olmadığını denetler.
 *
 * Kullanım:  npm run medya:kontrol          (raporlar, her zaman 0 ile çıkar)
 *            npm run medya:kontrol -- --strict   (eksik varsa 1 ile çıkar)
 *
 * Beklenen dosyalar: public/canlilar/<tür>.jpg (+ -k küçük boyutu),
 * public/ses/<tür>.mp3, public/duvar/<ad>.jpg. Her öğenin lisansı ve
 * kaynak sayfası src/data/media.json içindedir; dosyalar oradan
 * yeniden edinilebilir. Dosya yoksa uygulama kırık görsel göstermez:
 * canlı portreleri çizgisel desene, sesler ses modeline döner.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const strict = process.argv.includes("--strict");
const wanted = new Set();

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx|css|json)$/.test(name)) {
      const text = readFileSync(p, "utf8");
      for (const m of text.matchAll(/\/(canlilar|ses|duvar)\/[\w.-]+/g)) wanted.add(m[0]);
    }
  }
}
walk(join(root, "src"));

const eksik = [...wanted].filter((r) => !existsSync(join(root, "public", r))).sort();
const var_olan = wanted.size - eksik.length;
console.log(`Başvurulan yerel medya: ${wanted.size} dosya — var: ${var_olan}, eksik: ${eksik.length}`);
for (const prefix of ["/canlilar/", "/ses/", "/duvar/"]) {
  const list = eksik.filter((r) => r.startsWith(prefix));
  if (list.length) console.log(`\n${prefix} (${list.length} eksik):\n  ${list.join("\n  ")}`);
}
if (eksik.length) {
  console.log("\nNot: Eksik fotoğraf/ses, uygulamanın portre ve ses modeli yedeklerine düşmesi demektir; site çalışır.");
  console.log("Dosyaları src/data/media.json içindeki kaynak sayfalarından (lisans koşullarına uyarak) public/ altına geri koyun.");
}
process.exit(strict && eksik.length ? 1 : 0);
