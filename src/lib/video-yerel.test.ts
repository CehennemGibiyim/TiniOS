import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VideoHatasi, altyaziCoz, describeYerel, videoAraYerel, videoTrYerel } from "./video-yerel";

/* tarayıcı depoları */
const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
  configurable: true,
});

const jsonRes = (body: unknown, status = 200) =>
  ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => null } }) as unknown as Response;

const ROUTES = (over: Partial<Record<string, (u: string) => Promise<Response>>>) => {
  vi.stubGlobal("fetch", async (input: unknown) => {
    const u = String(input);
    for (const [key, fn] of Object.entries(over)) if (u.includes(key)) return fn!(u);
    throw new Error(`beklenmeyen fetch: ${u}`);
  });
};

beforeEach(() => store.clear());
afterEach(() => vi.unstubAllGlobals());

describe("altyaziCoz", () => {
  it("SRT'yi okur ve kayan tekrarları eler", () => {
    const cues = altyaziCoz(
      "1\n00:00:01,000 --> 00:00:03,500\nMerhaba dünya\n\n2\n00:00:03,500 --> 00:00:05,000\nMerhaba dünya\n\n3\n00:00:05,000 --> 00:00:07,000\nNasılsın?\n",
    );
    expect(cues).toHaveLength(2);
    expect(cues[0].text).toBe("Merhaba dünya");
    expect(cues[1].start).toBe(5);
  });
  it("WebVTT'yi de okur", () => {
    expect(altyaziCoz("WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nHello\n")).toHaveLength(1);
  });
});

describe("videoAraYerel", () => {
  it("Dailymotion + Archive.org sonuçları ve kaynak durumlarını döner", async () => {
    ROUTES({
      "api.dailymotion.com": async () =>
        jsonRes({
          list: [
            { id: "x1", title: "Kuşlar belgeseli", duration: 300, "owner.screenname": "Doga", thumbnail_360_url: "http://t/1.jpg", allow_embed: true },
            { id: "x2", title: "Kuşlar fragmanı", duration: 60, "owner.screenname": "Doga", thumbnail_360_url: "http://t/2.jpg", allow_embed: true },
          ],
        }),
      "archive.org/advancedsearch.php": async () =>
        jsonRes({ response: { docs: [{ identifier: "birds1", title: ["The Birds"], year: 1963 }] } }),
    });
    const { videos, sources } = await videoAraYerel("kuş");
    const yt = sources.find((s) => s.provider === "youtube");
    expect(yt?.state).toBe("anahtar-yok");
    expect(videos.some((v) => v.provider === "dailymotion")).toBe(true);
    expect(videos.every((v) => !/fragman/i.test(v.title))).toBe(true);
    // kus (Türkçe) sorgusu Archive.org'da İngilizce aday vermez (enTest 'kus' arar)
    expect(videos.filter((v) => v.provider === "archive")).toHaveLength(0);
  });

  it("kaynak hata verirse hata durumu bildirilir, arama çökmez", async () => {
    ROUTES({
      "api.dailymotion.com": async () => {
        throw new Error("500");
      },
      "archive.org/advancedsearch.php": async () => jsonRes({ response: { docs: [] } }),
    });
    const { sources } = await videoAraYerel("birds");
    expect(sources.find((s) => s.provider === "dailymotion")?.state).toBe("hata");
    expect(sources.find((s) => s.provider === "archive")?.state).toBe("ok");
  });
});

describe("describeYerel", () => {
  it("Archive.org meta bilgisini okur", async () => {
    ROUTES({
      "archive.org/metadata/": async () =>
        jsonRes({ metadata: { title: "Some Film", mediatype: "movies" }, is_dark: false }),
    });
    const d = await describeYerel({ provider: "archive", id: "somefilm", kind: "video" });
    expect(d?.title).toBe("Some Film");
  });
  it("başarısızsa null döner (çağıran yedek kullanır)", async () => {
    ROUTES({
      "archive.org/metadata/": async () => {
        throw new Error("404");
      },
    });
    expect(await describeYerel({ provider: "archive", id: "yok", kind: "video" })).toBeNull();
  });
});

describe("videoTrYerel", () => {
  it("Archive.org dışındakiler için Türkçe mesajlı 422 döner", async () => {
    await expect(videoTrYerel("youtube", "abc123")).rejects.toMatchObject({ status: 422 });
  });

  it("altyazıyı indirir, çevirir ve önbelleğe yazar", async () => {
    const meta = { files: [{ name: "film.mp4", size: "1000000" }, { name: "film.srt", size: "5000" }], metadata: { language: "en" } };
    ROUTES({
      "archive.org/metadata/": async () => jsonRes(meta),
      "archive.org/download/": async () =>
        ({ ok: true, status: 200, text: async () => "1\n00:00:01,000 --> 00:00:03,000\nHello world\n\n2\n00:00:03,000 --> 00:00:05,000\nGood morning\n", headers: { get: () => null } }) as unknown as Response,
      "translate.googleapis.com": async () =>
        jsonRes([[["Merhaba dünya\nGünaydın", "Hello world\nGood morning"]]]),
    });
    const dub = await videoTrYerel("archive", "ornek-film");
    expect(dub.cues).toHaveLength(2);
    expect(dub.cues[0].tr).toContain("Merhaba");
    expect(dub.videoUrl).toContain("ornek-film/film.mp4");
    const cache = JSON.parse(store.get("tinios-altyazi-cevirileri") ?? "{}") as Record<string, { tr: string[] }>;
    expect(cache["ornek-film"]?.tr).toHaveLength(2);
  });

  it("altyazı dosyası yoksa 422", async () => {
    ROUTES({
      "archive.org/metadata/": async () => jsonRes({ files: [{ name: "film.mp4", size: "1000" }], metadata: {} }),
    });
    await expect(videoTrYerel("archive", "altsiz")).rejects.toBeInstanceOf(VideoHatasi);
  });
});
