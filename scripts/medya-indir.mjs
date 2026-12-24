#!/usr/bin/env node
/**
 * Eksik yerel medya dosyalarını lisanslı kaynaklarından indirir.
 *
 * Kaynak: src/data/media.json içindeki her öğenin `imagePage` / `recording.page`
 * (Wikimedia Commons dosya sayfası) alanı. Dosyalar doğrudan Commons API ile
 * çözülüp `public/` altındaki başvurulan yollara yazılır.
 *
 * Kullanım:
 *   npm run medya:indir              indirir (var olanlar atlanır)
 *   npm run medya:indir -- --dry-run yalnızca yapılacakları listeler (ağ yok)
 *   npm run medya:indir -- --force   var olanları da indirir
 *
 * Not: Kaynak dosyanın biçimi başvurulan uzantıdan farklı olabilir (ör. .ogg
 * kayıt). Tarayıcı ses/medyayı uzantıya değil içeriğe bakarak açar; betik
 * uyuşmazlıkta uyarı basar.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const dryRun = process.argv.includes("--dry-run");
const force = process.argv.includes("--force");
const UA = "TiniOS-media-fetcher/1.0 (github.com/CehennemGibiyim/TiniOS)";
const root = process.cwd();

const media = JSON.parse(readFileSync(join(root, "src/data/media.json"), "utf8"));
const jobs = new Map(); // yerel yol -> kaynak sayfa
for (const item of Object.values(media)) {
  if (item.image && item.imagePage) jobs.set(item.image, item.imagePage);
  if (item.thumb && item.imagePage) jobs.set(item.thumb, item.imagePage);
  if (item.recording?.url && item.recording.page) jobs.set(item.recording.url, item.recording.page);
}

function commonsTitle(page) {
  const m = decodeURIComponent(page).match(/\/wiki\/File:(.+)$/);
  return m ? `File:${m[1].split("#")[0]}` : null;
}

const resolved = new Map();
async function resolve(title) {
  if (resolved.has(title)) return resolved.get(title);
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url%7Csize%7Cmime&titles=${encodeURIComponent(title)}`;
  const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`Commons API ${r.status}`);
  const d = await r.json();
  const pageInfo = Object.values(d?.query?.pages ?? {})[0];
  const info = pageInfo?.imageinfo?.[0];
  if (!info?.url) throw new Error("dosya bilgisi bulunamadı");
  resolved.set(title, info);
  return info;
}

const MIME_EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "audio/ogg": ".ogg", "audio/mpeg": ".mp3", "audio/mp4": ".m4a" };
let indirildi = 0, atlandi = 0, hatali = 0;
const list = [...jobs.entries()].sort(([a], [b]) => a.localeCompare(b));
console.log(`İş: ${list.length} dosya${dryRun ? " (kuru çalışma)" : ""}`);

for (const [local, page] of list) {
  const hedef = join(root, "public", local);
  if (!dryRun && existsSync(hedef) && !force) {
    atlandi++;
    continue;
  }
  const title = commonsTitle(page);
  if (dryRun) {
    console.log(`${existsSync(hedef) ? "var  " : "eksik"} ${local}  <-  ${title ?? page}`);
    continue;
  }
  if (!title) {
    console.error(`atlandı (Commons sayfası değil): ${local} <- ${page}`);
    hatali++;
    continue;
  }
  try {
    const info = await resolve(title);
    if (info.size > 30_000_000) throw new Error(`${(info.size / 1e6).toFixed(1)} MB çok büyük`);
    const beklenen = MIME_EXT[info.mime];
    if (beklenen && !local.toLowerCase().endsWith(beklenen)) {
      console.warn(`uyarı: ${local} uzantısı ${beklenen} değil (kaynak ${info.mime}); tarayıcı içeriğe bakarak açar`);
    }
    const r = await fetch(info.url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error(`indirme ${r.status}`);
    mkdirSync(dirname(hedef), { recursive: true });
    writeFileSync(hedef, Buffer.from(await r.arrayBuffer()));
    indirildi++;
  } catch (e) {
    console.error(`hata ${local}: ${e.message}`);
    hatali++;
  }
}

if (!dryRun) console.log(`\nİndirildi: ${indirildi} · atlandı (var): ${atlandi} · hata: ${hatali}`);
process.exit(hatali ? 1 : 0);
