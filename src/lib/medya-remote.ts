"use client";
import { useEffect, useRef, useState } from "react";
import mediaData from "@/data/media.json";
import { yolda } from "./mode";

/**
 * Yerel medya dosyası yoksa gerçek kaynağından getirme.
 *
 * Çekirdek arşivin fotoğrafları (src/data/media.json) Wikimedia Commons,
 * Pexels ve iNaturalist sayfalarına işaret eder; kayıtlar Commons dosyalarıdır.
 * Dosyalar depoya indirilmedikçe `/canlilar/...` ve `/ses/...` yolları 404
 * döner ve ekran harf/desen yedeğine düşerdi. Bu modül önce yerel yolu dener,
 * olmazsa aynı kaynaktan uzak adresi kurar:
 * - Commons `File:` sayfası → `Special:FilePath/<dosya>?width=...`
 * - Pexels fotoğraf sayfası → `images.pexels.com/photos/<id>/...`
 * - iNaturalist takson sayfası → taksonun açık lisanslı varsayılan fotoğrafı (API)
 * - hiçbiri yoksa → Türkçe Vikipedi özet görseli (ad üzerinden)
 * Seslerde de aynı yol izlenir (Commons dosya sayfası → Special:FilePath).
 */

type MediaEntry = {
  image?: string | null;
  thumb?: string | null;
  imagePage?: string | null;
  recording?: { url?: string; page?: string } | null;
};

const entries = Object.values(mediaData as Record<string, MediaEntry>);
const byLocalPath = new Map<string, MediaEntry>();
for (const e of entries) {
  if (e.image) byLocalPath.set(e.image, e);
  if (e.thumb) byLocalPath.set(e.thumb, e);
}
const recPageByPath = new Map<string, string>();
for (const e of entries) {
  if (e.recording?.url && e.recording?.page) recPageByPath.set(e.recording.url, e.recording.page);
}

function commonsFile(page: string): string | null {
  try {
    const u = new URL(page);
    if (u.hostname.endsWith("commons.wikimedia.org") && u.pathname.startsWith("/wiki/File:")) {
      return decodeURIComponent(u.pathname.slice("/wiki/File:".length));
    }
  } catch {}
  return null;
}

/** Kaynak sayfasından doğrudan yüklenebilen uzak görsel adresi (senkron kurulabilenler). */
export function uzakGorsel(page: string | null | undefined, width = 800): string | null {
  if (!page) return null;
  const file = commonsFile(page);
  if (file) return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
  try {
    const u = new URL(page);
    if (u.hostname.endsWith("pexels.com")) {
      const id = u.pathname.match(/-(\d+)\/?$/)?.[1] ?? u.pathname.match(/\/(\d+)\/?$/)?.[1];
      if (id) return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;
    }
  } catch {}
  return null;
}

/** Yerel görsel yolu için senkron uzak yedek (varsa). */
export function yerelYedekGorsel(src: string | null | undefined): string | null {
  if (!src) return null;
  const e = byLocalPath.get(src);
  return e ? uzakGorsel(e.imagePage) : null;
}

/** Yerel görsel yolunun kaynak sayfası (iNaturalist çözümlemesi için). */
export function medyaKaynakSayfasi(src: string | null | undefined): string | null {
  if (!src) return null;
  return byLocalPath.get(src)?.imagePage ?? null;
}

/** Yerel kayıt yolu için Commons dosya adresi (ses yedeği). */
export function sesYedegi(url: string): string | null {
  const page = recPageByPath.get(url);
  if (!page) return null;
  const file = commonsFile(page);
  return file ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}` : null;
}

const inatCache = new Map<string, Promise<string | null>>();
/** iNaturalist takson sayfasından açık lisanslı varsayılan fotoğrafı çeker. */
export function inatGorsel(page: string | null | undefined): Promise<string | null> {
  const key = page ?? "";
  const id = key.match(/inaturalist\.org\/taxa\/(\d+)/)?.[1];
  if (!id) return Promise.resolve(null);
  let p = inatCache.get(id);
  if (!p) {
    p = (async () => {
      try {
        const r = await fetch(`https://api.inaturalist.org/v1/taxa/${id}`, { headers: { accept: "application/json" } });
        if (!r.ok) return null;
        const d = (await r.json()) as { results?: { default_photo?: { square_url?: string; license_code?: string | null } | null }[] };
        const photo = d.results?.[0]?.default_photo;
        return photo?.license_code ? (photo.square_url ?? null) : null;
      } catch {
        return null;
      }
    })();
    inatCache.set(id, p);
  }
  return p;
}

const wikiCache = new Map<string, Promise<string | null>>();
/** Ad üzerinden Türkçe Vikipedi özet görselini bulur (son çare). */
export function wikiGorsel(ad: string): Promise<string | null> {
  const key = ad.trim();
  if (key.length < 3) return Promise.resolve(null);
  let p = wikiCache.get(key);
  if (!p) {
    p = (async () => {
      try {
        const r = await fetch(`https://tr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(key)}`, { headers: { accept: "application/json" } });
        if (!r.ok) return null;
        const d = (await r.json()) as { thumbnail?: { source?: string }; originalimage?: { source?: string } };
        return d.thumbnail?.source ?? d.originalimage?.source ?? null;
      } catch {
        return null;
      }
    })();
    wikiCache.set(key, p);
  }
  return p;
}

/**
 * Görsel zinciri: yerel dosya → kaynak sayfadan uzak adres → iNaturalist/Vikipedi → yok.
 * Dönüş: {src, onError, broken}; `broken` ise çağıran harf/desene düşmeli.
 */
export function useResolvedImage(localSrc: string | null, page: string | null | undefined, name: string) {
  const [src, setSrc] = useState<string | null>(localSrc ? yolda(localSrc) : null);
  const [asama, setAsama] = useState(0);
  const denAsync = useRef(false);
  const anahtar = `${localSrc ?? ""}|${name}`;
  const [oncekiAnahtar, setOncekiAnahtar] = useState(anahtar);
  if (anahtar !== oncekiAnahtar) {
    setOncekiAnahtar(anahtar);
    setAsama(0);
    setSrc(localSrc ? yolda(localSrc) : null);
  }

  useEffect(() => {
    denAsync.current = false;
    if (!localSrc) {
      let dead = false;
      void wikiGorsel(name).then((u) => {
        if (dead) return;
        if (u) {
          setSrc(u);
          setAsama(2);
        } else setAsama(3);
      });
      return () => {
        dead = true;
      };
    }
  }, [localSrc, name]);

  const onError = () => {
    if (asama >= 3) return;
    if (asama === 0) {
      const sync = (page ? uzakGorsel(page) : null) ?? yerelYedekGorsel(localSrc);
      if (sync) {
        setSrc(sync);
        setAsama(1);
        return;
      }
    }
    if (asama === 2 || denAsync.current) {
      setAsama(3);
      return;
    }
    denAsync.current = true;
    setAsama(2);
    setSrc(null);
    const pg = page ?? medyaKaynakSayfasi(localSrc);
    void (async () => {
      const u = (pg ? await inatGorsel(pg) : null) ?? (await wikiGorsel(name));
      if (u) setSrc(u);
      else setAsama(3);
    })();
  };

  return { src, onError, broken: asama >= 3 || !src };
}
