import { cached, UA } from "./external";

export type Cue = { start: number; end: number; text: string };

const stamp = (s: string) => {
  const p = s.replace(",", ".").split(":").map(Number);
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
};

/** SRT ve WebVTT biçimlerini okur; kaydırmalı otomatik altyazıların tekrarlarını eler. */
export function parseSubtitle(raw: string): Cue[] {
  const cues: Cue[] = [];
  for (const block of raw.replace(/\r/g, "").split(/\n\s*\n/)) {
    const lines = block.split("\n").filter(Boolean);
    const i = lines.findIndex((l) => l.includes("-->"));
    if (i < 0) continue;
    const m = lines[i].match(/((?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3})/);
    if (!m) continue;
    const text = lines.slice(i + 1).join(" ").replace(/<[^>]+>/g, "").replace(/\{[^}]+\}/g, "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    const prev = cues[cues.length - 1];
    if (prev && (prev.text === text || prev.text.includes(text))) continue;
    cues.push({ start: stamp(m[1]), end: stamp(m[2]), text });
  }
  return cues;
}

type Meta = { files?: { name: string; size?: string; format?: string }[]; metadata?: { language?: string | string[] } };

/** Archive.org öğesinden altyazı ve oynatılabilir video dosyasını seçer. */
export function archiveFiles(id: string) {
  return cached(`arsiv-dosya:${id}`, 7 * 86400, async () => {
    const r = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20000), cache: "no-store" });
    if (!r.ok) throw new Error(`Archive.org ${r.status}`);
    const m = (await r.json()) as Meta;
    const files = m.files ?? [];
    const subs = files.filter((f) => /\.(srt|vtt)$/i.test(f.name));
    const sub = subs.find((f) => /\.srt$/i.test(f.name) && !/asr/i.test(f.name)) ?? subs.find((f) => /\.srt$/i.test(f.name)) ?? subs.find((f) => /\.vtt$/i.test(f.name));
    const videos = files
      .filter((f) => /\.(mp4|ogv|webm)$/i.test(f.name) && Number(f.size ?? 0) > 0 && Number(f.size) < 200_000_000)
      .sort((a, b) => Number(b.size) - Number(a.size));
    const lang = [m.metadata?.language ?? []].flat()[0]?.toString().toLowerCase() ?? "";
    return {
      subtitle: sub ? { name: sub.name, auto: /asr/i.test(sub.name) } : null,
      video: videos[0]?.name ?? null,
      lang,
    };
  });
}

export async function fetchSubtitle(id: string, name: string): Promise<string> {
  const r = await fetch(`https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(name)}`, {
    headers: { "user-agent": UA },
    redirect: "follow",
    signal: AbortSignal.timeout(30000),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Altyazı ${r.status}`);
  return r.text();
}
