import { fmt, ZONES, zoneOf } from "./freq";
import { KART_ZIRVE_ETIKETI, OS_ADI, SITE_KOKU_METNI } from "./mode";

/**
 * Paylaşım kartı: canlı bilgisi ve frekans portresini tek PNG görselinde birleştirir.
 * Saf hesaplar (satırlar, çubuklar, dosya adı) test edilebilir; tuval çizimi istemcide çalışır.
 */

export type KartBilgisi = {
  ad: string;
  latin?: string | null;
  hz?: number | null;
  bolgeEtiketi?: string | null;
  fotoUrl?: string | null;
  renk?: string;
};

/** Kart üzerindeki bilgi satırları (zirve frekansı ve bölge etiketi). */
export function kartSatirlari(b: KartBilgisi): string[] {
  const satirlar: string[] = [];
  if (b.hz != null) satirlar.push(`${KART_ZIRVE_ETIKETI} ${fmt(b.hz)}`);
  if (b.bolgeEtiketi) satirlar.push(b.bolgeEtiketi);
  return satirlar;
}

const LOG_MIN = Math.log(7);
const LOG_MAX = Math.log(1_300_000);

/** Portre çubuk yükseklikleri: zirve, logaritmik cetvelde hz konumuna oturan bir tepecik kurar. */
export function kartCubuklari(hz: number | null, adet = 48): number[] {
  const pos = hz != null && hz > 0 ? Math.min(1, Math.max(0, (Math.log(hz) - LOG_MIN) / (LOG_MAX - LOG_MIN))) : 0.5;
  const gen = hz != null ? 0.09 : 0.3;
  const genlik = hz != null ? 0.88 : 0.25;
  return Array.from({ length: adet }, (_, i) => {
    const x = adet === 1 ? pos : i / (adet - 1);
    const v = 0.12 + genlik * Math.exp(-((x - pos) ** 2) / (2 * gen * gen));
    return Math.round(v * 1000) / 1000;
  });
}

const FOLD: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", İ: "i", Ö: "o", Ş: "s", Ü: "u" };

/** İndirilen kart dosyasının adı: slug ya da addan güvenli bir parça üretir. */
export function kartDosyaAdi(parca: string): string {
  const temiz = parca
    .toLowerCase()
    .split("")
    .map((c) => FOLD[c] ?? c)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `tinios-${temiz || "canli"}-paylasim-karti.png`;
}

function kartCiz(ctx: CanvasRenderingContext2D, b: KartBilgisi, img: HTMLImageElement | null): void {
  const W = 1200;
  const H = 630;
  const renk = b.renk ?? (b.hz != null ? ZONES[zoneOf(b.hz)].color : "#86dcb0");
  ctx.fillStyle = "#0b1a12";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = renk;
  ctx.fillRect(0, 0, W, 10);
  const sag = img ? 760 : W - 60;
  if (img) {
    const pw = W - 760;
    const ph = H;
    const olcek = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
    const dw = img.naturalWidth * olcek;
    const dh = img.naturalHeight * olcek;
    ctx.drawImage(img, 760 - (dw - pw) / 2, (ph - dh) / 2, dw, dh);
    const gr = ctx.createLinearGradient(560, 0, 820, 0);
    gr.addColorStop(0, "rgba(11,26,18,1)");
    gr.addColorStop(1, "rgba(11,26,18,0)");
    ctx.fillStyle = gr;
    ctx.fillRect(560, 0, 340, H);
  }
  const yukseklikler = kartCubuklari(b.hz ?? null);
  const taban = H - 110;
  const enYuksek = 190;
  const sol = 64;
  const genis = sag - sol - 64;
  const adim = genis / yukseklikler.length;
  ctx.fillStyle = renk;
  yukseklikler.forEach((v, i) => {
    const h = v * enYuksek;
    ctx.globalAlpha = 0.55 + v * 0.45;
    ctx.fillRect(sol + i * adim + 1, taban - h, Math.max(2, adim - 3), h);
  });
  ctx.globalAlpha = 1;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#9fd8bb";
  ctx.font = "600 30px system-ui, sans-serif";
  ctx.fillText(OS_ADI, 64, 92);
  let y = 168;
  ctx.fillStyle = "#ffffff";
  let boyut = 72;
  ctx.font = `800 ${boyut}px system-ui, sans-serif`;
  while (ctx.measureText(b.ad).width > sag - 128 && boyut > 34) {
    boyut -= 6;
    ctx.font = `800 ${boyut}px system-ui, sans-serif`;
  }
  ctx.fillText(b.ad, 64, y);
  y += 52;
  if (b.latin) {
    ctx.fillStyle = "#cfe8d8";
    ctx.font = "italic 38px Georgia, serif";
    ctx.fillText(b.latin, 64, y);
    y += 44;
  }
  ctx.fillStyle = "#e7f2ea";
  ctx.font = "600 34px system-ui, sans-serif";
  for (const s of kartSatirlari(b)) {
    y += 46;
    ctx.fillText(s, 64, y);
  }
  ctx.fillStyle = "#7fae94";
  ctx.font = "500 26px system-ui, sans-serif";
  ctx.fillText(SITE_KOKU_METNI, 64, H - 34);
}

async function kartFotograf(url: string): Promise<HTMLImageElement | null> {
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      const zaman = setTimeout(() => reject(new Error("zaman asimi")), 6000);
      img.onload = () => {
        clearTimeout(zaman);
        resolve();
      };
      img.onerror = () => {
        clearTimeout(zaman);
        reject(new Error("yuklenemedi"));
      };
      img.src = url;
    });
    return img;
  } catch {
    return null;
  }
}

/** Paylaşım kartını PNG veri adresi olarak üretir; fotoğraf yüklenemezse ya da tuvali boyarsa desensiz çizer. */
export async function kartOlustur(b: KartBilgisi): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("tuval yok");
  const img = b.fotoUrl ? await kartFotograf(b.fotoUrl) : null;
  kartCiz(ctx, b, img);
  try {
    return canvas.toDataURL("image/png");
  } catch {
    kartCiz(ctx, b, null);
    return canvas.toDataURL("image/png");
  }
}
