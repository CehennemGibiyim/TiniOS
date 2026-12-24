import { STATIK, yolda } from "./mode";

/** Ses, fotoğraf ve video aracısının erişebileceği sunucular */
export const MEDIA_HOSTS = new Set([
  "static.inaturalist.org",
  "inaturalist-open-data.s3.amazonaws.com",
  "xeno-canto.org",
  "www.xeno-canto.org",
  "upload.wikimedia.org",
  "commons.wikimedia.org",
  "videos.pexels.com",
  "images.pexels.com",
]);

export function allowedMedia(url: string) {
  try {
    const u = new URL(url);
    // Archive.org indirmeleri kendi depolama sunucularına yönlendirir (ia800123.us.archive.org gibi)
    const archive = u.hostname === "archive.org" || u.hostname.endsWith(".archive.org");
    return u.protocol === "https:" && (MEDIA_HOSTS.has(u.hostname) || archive);
  } catch {
    return false;
  }
}

export const proxied = (url: string) => (STATIK ? url : yolda(`/api/medya?u=${encodeURIComponent(url)}`));
