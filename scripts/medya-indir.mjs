#!/usr/bin/env node
/**
 * Eksik yerel medya dosyalarını lisanslı kaynaklarından indirir.
 *
 * Kaynak: src/data/media.json içindeki her öğenin `imagePage` / `recording.page`
 * alanı (Wikimedia Commons dosya sayfası, Pexels fotoğrafı ya da iNaturalist
 * taksonu). Dosyalar kaynak API'leriyle çözülüp (Commons görselleri 1024 px
 * küçük resim olarak) `public/` altındaki başvurulan yollara yazılır.
 * GitHub'da tek tıkla: Actions → "Medyayı getir" iş akışı.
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
async function resolveCommons(title) {
  if (resolved.has(title)) return resolved.get(title);
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url%7Csize%7Cmime&iiurlwidth=1024&titles=${encodeURIComponent(title)}`;
  const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`Commons API ${r.status}`);
  const d = await r.json();
  const pageInfo = Object.values(d?.query?.pages ?? {})[0];
  const info = pageInfo?.imageinfo?.[0];
  if (!info?.url) throw new Error("dosya bilgisi bulunamadı");
  resolved.set(title, info);
  return info;
}

/** Kaynak sayfasını indirilecek adrese çevirir: {url, mime}. */
async function resolveJob(local, page) {
  const pexelsId = page.match(/pexels\.com\//) ? page.match(/-(\d+)\/?$/)?.[1] ?? page.match(/\/(\d+)\/?$/)?.[1] : null;
  if (pexelsId) {
    return { url: `https://images.pexels.com/photos/${pexelsId}/pexels-photo-${pexelsId}.jpeg?auto=compress&cs=tinysrgb&w=1024`, mime: "image/jpeg" };
  }
  const inatId = page.match(/inaturalist\.org\/taxa\/(\d+)/)?.[1];
  if (inatId) {
    const r = await fetch(`https://api.inaturalist.org/v1/taxa/${inatId}`, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`iNaturalist API ${r.status}`);
    const photo = (await r.json())?.results?.[0]?.default_photo;
    if (!photo) throw new Error("takson fotoğrafı bulunamadı");
    const url = local.endsWith("-k.jpg") ? (photo.square_url ?? photo.url) : (photo.large_url ?? photo.medium_url ?? photo.url);
    if (!url) throw new Error("takson fotoğrafı bulunamadı");
    return { url, mime: "image/jpeg" };
  }
  const title = commonsTitle(page);
  if (!title) throw new Error("tanınmayan kaynak sayfası");
  const info = await resolveCommons(title);
  const gorsel = local.startsWith("/canlilar") && info.thumburl;
  return { url: gorsel ? info.thumburl : info.url, mime: gorsel ? "image/jpeg" : info.mime };
}

const MIME_EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "audio/ogg": ".ogg", "audio/mpeg": ".mp3", "audio/mp4": ".m4a" };
let indirildi = 0, atlandi = 0, hatali = 0;
const hatalar = [];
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
  try {
    const info = await resolveJob(local, page);
    const beklenen = MIME_EXT[info.mime];
    if (beklenen && !local.toLowerCase().endsWith(beklenen)) {
      console.warn(`uyarı: ${local} uzantısı ${beklenen} değil (kaynak ${info.mime}); tarayıcı içeriğe bakarak açar`);
    }
    const r = await fetch(info.url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(60000) });
    if (!r.ok) throw new Error(`indirme ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 30_000_000) throw new Error(`${(buf.length / 1e6).toFixed(1)} MB çok büyük`);
    mkdirSync(dirname(hedef), { recursive: true });
    writeFileSync(hedef, buf);
    indirildi++;
  } catch (e) {
    console.error(`hata ${local}: ${e.message}`);
    hatalar.push(`${local}: ${e.message}`);
    hatali++;
  }
}

if (!dryRun) console.log(`\nİndirildi: ${indirildi} · atlandı (var): ${atlandi} · hata: ${hatali}`);
// Hata özeti iş akışı açıklamasına da yazılır (Actions özet ekranında görünür).
if (hatalar.length) console.log(`::error title=Medya indirilemeyen dosyalar (${hatalar.length})::${hatalar.map((h) => `- ${h}`).join("%0A")}`);
// Kısmi başarı hata sayılmaz: inen dosyalar işlenir, kalanlar sonraki çalıştırmada
// (var olanlar atlanarak) tamamlanır. Uygulama eksikleri uzak yedekle karşılar.
process.exit(!dryRun && indirildi === 0 && hatali > 0 ? 1 : 0);
