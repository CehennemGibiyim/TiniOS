import { cached, UA } from "./external";

const DAY = 86400;
export type Translator = "deepl" | "google" | "anahtarsiz";

/** Google’ın anahtarsız ucu bu sunucudan sürekli engellendiği için MyMemory kullanılır; e-posta verilirse kotası büyür. */

/** Anahtar varsa resmî servis, yoksa anahtarsız uç (hız sınırına tâbi). */
export function translatorName(): Translator {
  if (process.env.DEEPL_API_KEY) return "deepl";
  if (process.env.GOOGLE_TRANSLATE_KEY) return "google";
  return "anahtarsiz";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function deepl(texts: string[], source: string): Promise<string[]> {
  const key = process.env.DEEPL_API_KEY!;
  const host = key.endsWith(":fx") ? "https://api-free.deepl.com" : "https://api.deepl.com";
  const body = new URLSearchParams({ target_lang: "TR", source_lang: source.toUpperCase() });
  texts.forEach((t) => body.append("text", t));
  const r = await fetch(`${host}/v2/translate`, {
    method: "POST",
    headers: { authorization: `DeepL-Auth-Key ${key}`, "content-type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(30000),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`DeepL ${r.status}`);
  return ((await r.json()) as { translations: { text: string }[] }).translations.map((t) => t.text);
}

async function google(texts: string[], source: string): Promise<string[]> {
  const r = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${process.env.GOOGLE_TRANSLATE_KEY}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ q: texts, source, target: "tr", format: "text" }),
    signal: AbortSignal.timeout(30000),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Google ${r.status}`);
  return ((await r.json()) as { data: { translations: { translatedText: string }[] } }).data.translations.map((t) => t.translatedText);
}

async function myMemory(texts: string[], source: string): Promise<string[]> {
  const out: string[] = [];
  for (const t of texts) {
    // MyMemory tek istekte en çok 500 bayt kabul eder
    const q = t.length > 480 ? t.slice(0, 480) : t;
    const params = new URLSearchParams({ q, langpair: `${source}|tr` });
    if (process.env.MYMEMORY_EMAIL) params.set("de", process.env.MYMEMORY_EMAIL);
    let text = t;
    for (let attempt = 0; attempt < 3; attempt++) {
      const r = await fetch(`https://api.mymemory.translated.net/get?${params}`, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20000), cache: "no-store" });
      if (!r.ok) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      const d = (await r.json()) as { responseStatus: number | string; responseData: { translatedText: string } };
      if (String(d.responseStatus) === "429" || /QUOTA|LIMIT/i.test(d.responseData?.translatedText ?? "")) throw new Error("Anahtarsız çeviri kotası doldu. DEEPL_API_KEY ekleyin ya da MYMEMORY_EMAIL tanımlayın.");
      text = d.responseData.translatedText || t;
      break;
    }
    out.push(text);
    await sleep(350);
  }
  return out;
}

/** Anahtarsız uç: önce Google’ın ucu, o engellenirse MyMemory. */
async function free(texts: string[], source: string): Promise<string[]> {
  try {
    return await googleFree(texts, source);
  } catch {
    return myMemory(texts, source);
  }
}

async function googleFree(texts: string[], source: string): Promise<string[]> {
  const ask = async (q: string): Promise<string> => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${source}&tl=tr&dt=t&q=${encodeURIComponent(q)}`;
      const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20000), cache: "no-store" });
      if (r.status === 429) {
        await sleep(4000 * (attempt + 1));
        continue;
      }
      if (!r.ok) throw new Error(`Çeviri ${r.status}`);
      const d = (await r.json()) as [[string, string][]];
      return d[0].map((p) => p[0]).join("");
    }
    throw new Error("Çeviri hız sınırında");
  };
  const joined = await ask(texts.join("\n"));
  const parts = joined.split("\n");
  if (parts.length === texts.length) return parts;
  const out: string[] = [];
  for (const t of texts) {
    out.push(await ask(t));
    await sleep(700);
  }
  return out;
}

/** Metinleri Türkçeye çevirir. Parçalar hâlinde çalışır; en fazla 40 satır ya da 4000 karakter bir istekte. */
export async function toTurkish(texts: string[], source: string): Promise<{ text: string; translator: Translator }> {
  const kind = translatorName();
  const out: string[] = [];
  let batch: string[] = [];
  let size = 0;
  const flush = async () => {
    if (!batch.length) return;
    const part =
      kind === "deepl" ? await deepl(batch, source)
      : kind === "google" ? await google(batch, source)
      : await free(batch, source);
    out.push(...part);
    batch = [];
    size = 0;
    if (kind === "anahtarsiz") await sleep(1200);
  };
  for (const t of texts) {
    if (batch.length >= 40 || size + t.length > 4000) await flush();
    batch.push(t);
    size += t.length;
  }
  await flush();
  return { text: out.join("\u0000"), translator: kind };
}

/** Önbellekli: aynı altyazı iki kez çevrilmez. */
export function translateCues(key: string, texts: string[], source: string) {
  return cached(`ceviri:${key}`, 30 * DAY, async () => {
    const { text, translator } = await toTurkish(texts, source);
    return { tr: text.split("\u0000"), translator };
  });
}
