"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { stop } from "@/lib/audio";
import { ilerlemeKaydet, ilerlemeOku, izlemeKaydet, izlendiMi, izlemeListesi } from "@/lib/izleme";
import { DOC_CLASSES } from "@/lib/doc-classes";
import type { DocTarget, LibraryVideo, Provider, SourceState, SpeciesVideos, VideoLang } from "@/lib/types";
import { Icon } from "../bits";
import { DubPlayer } from "./DubPlayer";
import { useOs } from "../os/context";
import { katalogdaYokMetni, SINIFINDAN_ETIKETI, tumuMetni, videoArsivindeBasligi, BELGESEL_ARA_ETIKETI, BELGESEL_ARA_YER_TUTUCU, CANLI_SINIFLARI_ETIKETI, DIL_ETIKETI, OYINATICI_ETIKETI, SON_IZLEDIKLERIN_ETIKETI, VIDEO_BAGLANTISI_ETIKETI, VIDEO_BAGLANTISI_YER_TUTUCU, VIDEO_KAYNAGI_ETIKETI, TURKCE_SES_ALTYAZIYLA_IZLE_METNI, KAPAT_METNI, BUTUN_DILLER_SECENEGI, TURKCE_SES_ALTYAZI_SECENEGI, INGILIZCE_SECENEGI, BUTUN_KAYNAKLAR_SECENEGI, BAGLANTIYLA_EKLE_METNI, BUTUN_SINIFLAR_METNI, YENIDEN_DENE_METNI, BELGESELLER_YUKLENIYOR_METNI, VIDEO_ARSIVLERINDE_ARANIYOR_METNI, AKRABA_BELGESELLER_NOTU, YAKIN_AKRABALARI_BASLIGI, SUZGECLE_VIDEO_YOK_METNI, ARSIVLERDE_CANLI_ARA_METNI, ARANIYOR_METNI, YENI_BELGESEL_BULUNAMADI_METNI, YOUTUBE_ARAMA_KAPALI_METNI, YOUTUBE_DAHA_FAZLASI_METNI, YOUTUBE_DA_ARA_METNI, IZLENDI_ROZETI_METNI, SINIFI_ETIKETI, SECIN_SECENEGI, DILI_ETIKETI, TURKCE_SECENEGI, TURKCE_ALTYAZI_SECENEGI, BILMIYORUM_SECENEGI, DENETLENIYOR_METNI, EKLE_IZLE_METNI, VIDEO_EKLE_ACIKLAMASI, OYNATMA_LISTESI_ETIKETI, videoListedenCikarEtiketi } from "@/lib/mode";
import { norm } from "./search";

const PROVIDERS: Record<Provider, string> = { youtube: "YouTube", dailymotion: "Dailymotion", archive: "Archive.org", vimeo: "Vimeo" };
const LANGS: Record<VideoLang, string> = { tr: "Türkçe", "tr-alt": "Türkçe altyazı", en: "İngilizce", bilinmiyor: "Dili belirtilmemiş" };
const keyOf = (v: LibraryVideo) => `${v.provider}:${v.id}`;
const labelOf = (classId: string) => DOC_CLASSES.find((c) => c.id === classId)?.label ?? "Karışık";

function embedUrl(v: LibraryVideo) {
  const id = encodeURIComponent(v.id);
  if (v.provider === "youtube") {
    // Türkçe arayüz; videoda Türkçe altyazı varsa kendiliğinden açılır.
    // İlerleme takibi için IFrame API etkin; kaldığı yer start ile geri yüklenir.
    const origin = typeof window !== "undefined" ? `&origin=${encodeURIComponent(window.location.origin)}` : "";
    const iler = v.kind === "video" ? ilerlemeOku(v.provider, v.id) : null;
    const start = iler && iler.sn >= 10 ? `&start=${Math.floor(iler.sn)}` : "";
    const common = `autoplay=1&rel=0&hl=tr&cc_lang_pref=tr&cc_load_policy=1&playsinline=1&enablejsapi=1${origin}${start}`;
    return v.kind === "playlist" ? `https://www.youtube-nocookie.com/embed/videoseries?list=${id}&${common}` : `https://www.youtube-nocookie.com/embed/${id}?${common}`;
  }
  if (v.provider === "dailymotion") return `https://geo.dailymotion.com/player.html?video=${id}`;
  if (v.provider === "vimeo") return `https://player.vimeo.com/video/${id}?autoplay=1&texttrack=tr&api=1`;
  return `https://archive.org/embed/${id}?autoplay=1`;
}
function pageUrl(v: LibraryVideo) {
  if (v.provider === "youtube") return `https://www.youtube.com/${v.kind === "playlist" ? "playlist?list=" : "watch?v="}${v.id}`;
  if (v.provider === "dailymotion") return `https://www.dailymotion.com/video/${v.id}`;
  if (v.provider === "vimeo") return `https://vimeo.com/${v.id}`;
  return `https://archive.org/details/${v.id}`;
}
function length(s: number) {
  const m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)} sa ${m % 60} dk` : m ? `${m} dk` : `${s} sn`;
}

export function VideoLibrary({ target }: { target: DocTarget }) {
  const os = useOs();
  const { api } = os;
  const [all, setAll] = useState<LibraryVideo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const targetQuery = !target.focus ? "" : target.kind === "arsiv" ? `slug=${target.slug}` : target.id ? `id=${target.id}` : `latin=${encodeURIComponent(target.latin ?? "")}`;
  const [classId, setClassId] = useState("");
  const [text, setText] = useState("");
  const [closedQuery, setClosedQuery] = useState("");
  const query = targetQuery === closedQuery ? "" : targetQuery;
  const [seen, setSeen] = useState(target);
  // aynı canlı yeniden açılırsa sınıf süzgeci kalkar, canlının belgeselleri gelir
  if (seen !== target) {
    setSeen(target);
    if (target.focus) {
      setClosedQuery("");
      setClassId("");
      setText("");
    }
  }
  const [species, setSpecies] = useState<{ q: string; data?: SpeciesVideos; error?: string } | null>(null);
  const [lang, setLang] = useState<"" | "tr" | "en">("");
  const [provider, setProvider] = useState<Provider | "">("");
  const [live, setLive] = useState<{ q: string; busy?: boolean; videos: LibraryVideo[]; sources: SourceState[]; error?: string } | null>(null);
  const [playing, setPlaying] = useState<LibraryVideo | null>(null);
  const [dubbing, setDubbing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const cerceve = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    let dead = false;
    api<LibraryVideo[]>("/api/video")
      .then((v) => !dead && setAll(v))
      .catch((e: Error) => !dead && setError(e.message));
    return () => {
      dead = true;
    };
  }, [api, retry]);

  useEffect(() => {
    if (!query) return;
    let dead = false;
    api<SpeciesVideos>(`/api/video/canli?${query}`)
      .then((data) => !dead && setSpecies({ q: query, data }))
      .catch((e: Error) => !dead && setSpecies({ q: query, error: e.message }));
    return () => {
      dead = true;
    };
  }, [api, query]);

  // YouTube ilerlemesi: oynatıcıdan süre bilgisi sorulur (başarısız olursa sessizce geçilir).
  useEffect(() => {
    if (!playing || playing.provider !== "youtube" || playing.kind !== "video") return;
    const hedefId = playing.id;
    const dinle = (e: MessageEvent) => {
      if (e.origin !== "https://www.youtube.com") return;
      if (cerceve.current && e.source !== cerceve.current.contentWindow) return;
      try {
        const d = JSON.parse(typeof e.data === "string" ? e.data : "") as { event?: string; info?: { currentTime?: unknown; duration?: unknown } };
        const ct = d.info?.currentTime;
        const dur = d.info?.duration;
        if (d.event === "infoDelivery" && typeof ct === "number" && typeof dur === "number" && dur > 0) {
          ilerlemeKaydet("youtube", hedefId, ct, dur);
        }
      } catch {}
    };
    const sor = () => {
      try {
        cerceve.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "getCurrentTime", args: [] }), "https://www.youtube.com");
      } catch {}
    };
    window.addEventListener("message", dinle);
    const iv = setInterval(sor, 5000);
    const ilk = setTimeout(sor, 2500);
    return () => {
      window.removeEventListener("message", dinle);
      clearInterval(iv);
      clearTimeout(ilk);
    };
  }, [playing]);

  // Vimeo ilerlemesi: playProgress olayları konumu bildirir; hazır olunca kaldığı yere sarılır.
  useEffect(() => {
    if (!playing || playing.provider !== "vimeo") return;
    const hedefId = playing.id;
    const gonder = (obj: Record<string, unknown>) => {
      try {
        cerceve.current?.contentWindow?.postMessage(JSON.stringify(obj), "https://player.vimeo.com");
      } catch {}
    };
    const dinle = (e: MessageEvent) => {
      if (e.origin !== "https://player.vimeo.com") return;
      if (cerceve.current && e.source !== cerceve.current.contentWindow) return;
      try {
        const d = JSON.parse(typeof e.data === "string" ? e.data : "") as { event?: string; data?: { seconds?: unknown; duration?: unknown } };
        if (d.event === "ready") {
          gonder({ method: "addEventListener", value: "playProgress" });
          const iler = ilerlemeOku("vimeo", hedefId);
          if (iler && iler.sn >= 10) gonder({ method: "seekTo", value: iler.sn });
        } else if (d.event === "playProgress") {
          const sn = d.data?.seconds;
          const dur = d.data?.duration;
          if (typeof sn === "number" && typeof dur === "number" && dur > 0) ilerlemeKaydet("vimeo", hedefId, sn, dur);
        }
      } catch {}
    };
    window.addEventListener("message", dinle);
    return () => window.removeEventListener("message", dinle);
  }, [playing]);

  const play = useCallback((v: LibraryVideo) => {
    stop();
    izlemeKaydet(v.provider, v.id);
    setPlaying(v);
    requestAnimationFrame(() => stage.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }, []);

  const term = norm(text.trim());
  const keep = useCallback(
    (v: LibraryVideo) => (!provider || v.provider === provider) && (!lang || (lang === "tr" ? v.lang === "tr" || v.lang === "tr-alt" : v.lang === "en")),
    [provider, lang],
  );
  const shown = useMemo(() => (all ?? []).filter((v) => keep(v) && (!term || norm(`${v.title} ${v.channel} ${labelOf(v.classId)}`).includes(term))), [all, keep, term]);
  const groups = DOC_CLASSES.map((c) => ({ ...c, list: shown.filter((v) => v.classId === c.id) }));
  const known = new Set((all ?? []).map(keyOf));
  const liveNow = live && live.q === text.trim() ? live : null;
  const fresh = (liveNow?.videos ?? []).filter((v) => keep(v) && !known.has(keyOf(v)));

  const searchArchives = async () => {
    const q = text.trim();
    setLive({ q, busy: true, videos: [], sources: [] });
    try {
      setLive({ q, ...(await api<{ videos: LibraryVideo[]; sources: SourceState[] }>(`/api/video/ara?q=${encodeURIComponent(q)}`)) });
    } catch (e) {
      setLive({ q, videos: [], sources: [], error: (e as Error).message });
    }
  };
  const openClass = (id: string) => {
    setClassId(id);
    if (targetQuery) setClosedQuery(targetQuery);
  };
  const remove = async (v: LibraryVideo) => {
    try {
      await api(`/api/video/${v.dbId}`, { method: "DELETE" });
      setAll((l) => (l ?? []).filter((x) => x.dbId !== v.dbId));
      os.say("Video listenizden çıkarıldı.");
    } catch (e) {
      os.say((e as Error).message);
    }
  };

  const chip = (on: boolean) => `whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold ${on ? "bg-white text-ink" : "bg-white/10 hover:bg-white/20"}`;
  const grid = "grid grid-cols-2 gap-x-3 gap-y-5 @2xl:grid-cols-3 @4xl:grid-cols-4";
  const cards = (list: LibraryVideo[], ilerlemeYuzdesiGoster = false) => list.map((v) => <Card key={keyOf(v)} v={v} on={!!playing && keyOf(playing) === keyOf(v)} onPlay={() => play(v)} onRemove={v.own ? () => void remove(v) : undefined} ilerlemeYuzdesiGoster={ilerlemeYuzdesiGoster} />);
  const sp = species?.q === query ? species : null;
  // Son izlenenler: kayıt sırasının tersi, kütüphanede hâlâ duranlar (playing yenilenince tazelenir)
  const sonIzlenenler = useMemo(() => {
    const byKey = new Map((all ?? []).map((v) => [keyOf(v), v]));
    const out: LibraryVideo[] = [];
    for (const k of [...izlemeListesi()].reverse()) {
      const v = byKey.get(k);
      if (v) out.push(v);
      if (out.length >= 12) break;
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, playing]);

  return (
    <div className="grid min-h-full grid-cols-[minmax(0,1fr)] content-start gap-5 bg-ink p-4 text-white @3xl:p-6">
      {playing && (
        <section ref={stage} aria-label={OYINATICI_ETIKETI} className="scroll-mt-4">
          {playing.provider === "archive" && dubbing === keyOf(playing) ? (
            <div className="mx-auto w-full max-w-[min(100%,calc(68vh*16/9))]"><DubPlayer key={keyOf(playing)} v={playing} /></div>
          ) : (
          <div className="mx-auto aspect-video w-full max-w-[min(100%,calc(68vh*16/9))] overflow-hidden rounded-xl bg-black">
            <iframe
              ref={cerceve}
              key={keyOf(playing)} src={embedUrl(playing)} title={playing.title} className="size-full border-0" allowFullScreen
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
          )}
          <div className="mt-3 flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1 basis-64">
              <h2 className="text-[19px] font-bold leading-snug">{playing.title}</h2>
              <p className="mt-0.5 text-[13px] text-white/80">{playing.channel} · {labelOf(playing.classId)} · {LANGS[playing.lang]}</p>
              {playing.provider === "archive" && dubbing !== keyOf(playing) && (
                <button type="button" className="mt-2 btn bg-needle! hover:bg-[#b92f0f]!" onClick={() => setDubbing(keyOf(playing))}>
                  <Icon name="vol" size={14} /> {TURKCE_SES_ALTYAZIYLA_IZLE_METNI}
                </button>
              )}
              {playing.provider === "youtube" && playing.lang !== "tr" && <p className="mt-1 max-w-[70ch] text-[13px] text-white/80">Türkçe altyazı: oynatıcıda dişli simgesi › Altyazılar › Otomatik çevir › Türkçe. Kanal Türkçe ses eklediyse aynı menüde “Ses parçası” görünür.</p>}
            </div>
            <a className="btn bg-white/10! hover:bg-white/20!" href={pageUrl(playing)} target="_blank" rel="noreferrer">{PROVIDERS[playing.provider]}’da aç <Icon name="link" size={14} /></a>
            <button type="button" className="btn bg-white/10! hover:bg-white/20!" onClick={() => setPlaying(null)}>{KAPAT_METNI}</button>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <form className="relative min-w-0 flex-1 basis-56" onSubmit={(e) => { e.preventDefault(); if (text.trim().length >= 2) void searchArchives(); }}>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soft"><Icon name="search" size={16} /></span>
          <input type="search" className="field pl-9!" value={text} onChange={(e) => setText(e.target.value)} placeholder={BELGESEL_ARA_YER_TUTUCU} aria-label={BELGESEL_ARA_ETIKETI} />
        </form>
        <select className="field w-auto!" value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} aria-label={DIL_ETIKETI}>
          <option value="">{BUTUN_DILLER_SECENEGI}</option><option value="tr">{TURKCE_SES_ALTYAZI_SECENEGI}</option><option value="en">{INGILIZCE_SECENEGI}</option>
        </select>
        <select className="field w-auto!" value={provider} onChange={(e) => setProvider(e.target.value as Provider | "")} aria-label={VIDEO_KAYNAGI_ETIKETI}>
          <option value="">{BUTUN_KAYNAKLAR_SECENEGI}</option>
          {(Object.keys(PROVIDERS) as Provider[]).map((p) => <option key={p} value={p}>{PROVIDERS[p]}</option>)}
        </select>
        <button type="button" className="btn bg-needle! hover:bg-[#b92f0f]!" aria-expanded={adding} onClick={() => setAdding((v) => !v)}>{BAGLANTIYLA_EKLE_METNI}</button>
      </div>

      {adding && <AddVideo classId={classId || sp?.data?.classId || ""} onAdded={(v) => { setAll((l) => [...(l ?? []).filter((x) => keyOf(x) !== keyOf(v) || !x.own), v]); setAdding(false); play(v); os.say(`“${labelOf(v.classId)}” sınıfına eklendi.`); }} />}

      <nav aria-label={CANLI_SINIFLARI_ETIKETI} className="flex gap-1.5 overflow-x-auto pb-1 @3xl:flex-wrap">
        <button type="button" aria-pressed={!classId && !query} className={chip(!classId && !query)} onClick={() => openClass("")}>{BUTUN_SINIFLAR_METNI} <span className="font-normal opacity-75">{shown.length}</span></button>
        {groups.map((g) => (
          <button key={g.id} type="button" aria-pressed={classId === g.id && !query} className={chip(classId === g.id && !query)} onClick={() => openClass(g.id)}>{g.label} <span className="font-normal opacity-75">{g.list.length}</span></button>
        ))}
      </nav>

      {error && <div className="grid justify-items-start gap-2"><p role="alert">{error}</p><button type="button" className="btn bg-white! text-ink!" onClick={() => { setError(null); setRetry((n) => n + 1); }}>{YENIDEN_DENE_METNI}</button></div>}
      {!all && !error && <p role="status" className="text-white/80">{BELGESELLER_YUKLENIYOR_METNI}</p>}

      {query && !term && (
        <section aria-live="polite">
          <h2 className="text-[22px] font-bold">{sp?.data?.title ?? target.label ?? "Bu canlı"} belgeselleri</h2>
          {!sp && <p role="status" className="mt-2 text-white/80">{VIDEO_ARSIVLERINDE_ARANIYOR_METNI}</p>}
          {sp?.error && <p role="alert" className="mt-2">{sp.error}</p>}
          {sp?.data && (
            <>
              {sp.data.matches.filter(keep).length ? <ul className={`mt-3 ${grid}`}>{cards(sp.data.matches.filter(keep))}</ul> : <p className="mt-2 max-w-[65ch]">{AKRABA_BELGESELLER_NOTU}</p>}
              <Outside query={`${sp.data.title} belgeseli`} sources={sp.data.sources} />
              {sp.data.kin.filter(keep).length > 0 && (
                <>
                  <h2 className="mt-8 text-[22px] font-bold">{YAKIN_AKRABALARI_BASLIGI}</h2>
                  <ul className={`mt-3 ${grid}`}>{cards(sp.data.kin.filter(keep))}</ul>
                </>
              )}
              <h2 className="mt-8 text-[22px] font-bold">{SINIFINDAN_ETIKETI} {labelOf(sp.data.classId)}</h2>
              <ul className={`mt-3 ${grid}`}>{cards(shown.filter((v) => v.classId === sp.data!.classId && ![...sp.data!.matches, ...sp.data!.kin].some((m) => keyOf(m) === keyOf(v))))}</ul>
            </>
          )}
        </section>
      )}

      {all && (!query || term) && (
        <>
          {!term && !classId && sonIzlenenler.length > 0 && (
            <section aria-label={SON_IZLEDIKLERIN_ETIKETI}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-[19px] font-bold">{SON_IZLEDIKLERIN_ETIKETI}</h2>
              </div>
              <ul className={`mt-2 flex snap-x gap-3 overflow-x-auto pb-2 *:w-[190px] *:shrink-0 *:snap-start @3xl:*:w-[230px]`}>{cards(sonIzlenenler, true)}</ul>
            </section>
          )}
          {classId ? (
            <section>
              <h2 className="text-[22px] font-bold">{labelOf(classId)}</h2>
              <ul className={`mt-3 ${grid}`}>{cards(groups.find((g) => g.id === classId)!.list)}</ul>
              {!groups.find((g) => g.id === classId)!.list.length && <p className="text-white/85">{SUZGECLE_VIDEO_YOK_METNI}</p>}
            </section>
          ) : (
            groups.filter((g) => g.list.length).map((g) => (
              <section key={g.id} aria-label={g.label}>
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-[19px] font-bold">{g.label}</h2>
                  <button type="button" className="whitespace-nowrap text-[13px] font-semibold underline underline-offset-4" onClick={() => openClass(g.id)}>{tumuMetni(g.list.length)}</button>
                </div>
                <ul className="mt-2 flex snap-x gap-3 overflow-x-auto pb-2 *:w-[190px] *:shrink-0 *:snap-start @3xl:*:w-[230px]">{cards(g.list.slice(0, 12))}</ul>
              </section>
            ))
          )}
          {term && !shown.length && <p>{katalogdaYokMetni(text.trim())}</p>}
          {term.length >= 2 && (
            <section aria-live="polite" className="border-t border-white/15 pt-4">
              <h2 className="text-[19px] font-bold">{videoArsivindeBasligi(text.trim())}</h2>
              {!liveNow ? <button type="button" className="btn mt-2 bg-white! text-ink!" onClick={() => void searchArchives()}>{ARSIVLERDE_CANLI_ARA_METNI}</button>
                : liveNow.busy ? <p role="status" className="mt-2 text-white/80">{ARANIYOR_METNI}</p>
                : <>
                    {liveNow.error && <p role="alert" className="mt-2">{liveNow.error}</p>}
                    {fresh.length ? <ul className={`mt-3 ${grid}`}>{cards(fresh)}</ul> : !liveNow.error && <p className="mt-2">{YENI_BELGESEL_BULUNAMADI_METNI}</p>}
                    <Outside query={`${text.trim()} belgeseli`} sources={liveNow.sources} />
                  </>}
            </section>
          )}
        </>
      )}
      <p className="text-[12px] text-white/70">Videolar kendi platformlarının oynatıcısında oynar; hakları yükleyenlerine aittir ve sahibi kaldırırsa oynamaz. Dailymotion ve YouTube reklam gösterebilir.</p>
    </div>
  );
}

function Outside({ query, sources }: { query: string; sources: SourceState[] }) {
  const down = sources.filter((s) => s.state === "hata").map((s) => PROVIDERS[s.provider]);
  const noKey = sources.some((s) => s.state === "anahtar-yok");
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-white/8 p-3 text-[13px]">
      <p className="min-w-0 flex-1 basis-64">
        {noKey ? YOUTUBE_ARAMA_KAPALI_METNI : YOUTUBE_DAHA_FAZLASI_METNI}
        {down.length > 0 && ` ${down.join(" ve ")} şu anda yanıt vermedi.`}
      </p>
      <a className="btn bg-white/10! hover:bg-white/20!" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`} target="_blank" rel="noreferrer">{YOUTUBE_DA_ARA_METNI} <Icon name="link" size={14} /></a>
    </div>
  );
}

function Card({ v, on, onPlay, onRemove, ilerlemeYuzdesiGoster = false }: { v: LibraryVideo; on: boolean; onPlay: () => void; onRemove?: () => void; ilerlemeYuzdesiGoster?: boolean }) {
  const [broken, setBroken] = useState(false);
  const iler = v.kind === "video" ? ilerlemeOku(v.provider, v.id) : null;
  const yuzde = iler ? Math.round(iler.yuzde * 100) : 0;
  const kalan = iler ? Math.max(0, Math.round(iler.sure - iler.sn)) : 0;
  return (
    <li className="relative min-w-0">
      <button type="button" onClick={onPlay} aria-current={on || undefined} className="group block w-full text-left">
        <span className={`relative block aspect-video overflow-hidden rounded-lg bg-[#1f4434] ${on ? "ring-2 ring-needle ring-offset-2 ring-offset-ink" : ""}`}>
          {v.thumb && !broken && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="size-full object-cover transition-transform duration-300 group-hover:scale-105" />
          )}
          <span className="absolute inset-0 grid place-items-center"><span className="grid size-11 place-items-center rounded-full bg-black/65 group-hover:bg-needle"><Icon name="play" size={18} fill /></span></span>
          {(v.duration || v.kind === "playlist") && <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums">{v.kind === "playlist" ? OYNATMA_LISTESI_ETIKETI : length(v.duration!)}</span>}
          {izlendiMi(v.provider, v.id) && <span className="absolute left-1.5 top-1.5 rounded bg-[#1d7a4d] px-1.5 py-0.5 text-[11px] font-semibold text-white">{IZLENDI_ROZETI_METNI}</span>}
          {iler && <span className="absolute inset-x-0 bottom-0 h-1 bg-white/35"><span className="block h-full bg-[#e5484d]" style={{ width: `${yuzde}%` }} /></span>}
        </span>
        <span className="mt-2 line-clamp-2 block text-[14px] font-semibold leading-snug group-hover:underline">{v.title}</span>
        {ilerlemeYuzdesiGoster && iler && <span className="mt-0.5 block truncate text-[12px] font-semibold text-white/85">%{yuzde} izlendi{kalan > 0 && ` · ${length(kalan)} kaldı`}</span>}
        <span className="mt-0.5 block truncate text-[12px] text-white/75">{v.channel}</span>
        <span className="block truncate text-[12px] text-white/75">{v.channel.startsWith(PROVIDERS[v.provider]) ? "" : `${PROVIDERS[v.provider]} · `}{LANGS[v.lang]}</span>
      </button>
      {onRemove && <button type="button" onClick={onRemove} aria-label={videoListedenCikarEtiketi(v.title)} className="absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-black/75 hover:bg-needle"><Icon name="close" size={14} /></button>}
    </li>
  );
}

function AddVideo({ classId, onAdded }: { classId: string; onAdded: (v: LibraryVideo) => void }) {
  const { api } = useOs();
  const [url, setUrl] = useState("");
  const [cls, setCls] = useState(classId);
  const [lang, setLang] = useState("tr");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      className="grid gap-3 rounded-xl bg-white/8 p-4 @2xl:grid-cols-[minmax(0,1fr)_auto_auto_auto] @2xl:items-end"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        try {
          onAdded(await api<LibraryVideo>("/api/video", { method: "POST", body: JSON.stringify({ url, classId: cls, lang }) }));
        } catch (x) {
          setErr((x as Error).message);
          setBusy(false);
        }
      }}
    >
      <label className="grid gap-1 text-[13px] font-semibold">{VIDEO_BAGLANTISI_ETIKETI}<input className="field" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder={VIDEO_BAGLANTISI_YER_TUTUCU} /></label>
      <label className="grid gap-1 text-[13px] font-semibold">{SINIFI_ETIKETI}
        <select className="field" required value={cls} onChange={(e) => setCls(e.target.value)}><option value="">{SECIN_SECENEGI}</option>{DOC_CLASSES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
      </label>
      <label className="grid gap-1 text-[13px] font-semibold">{DILI_ETIKETI}
        <select className="field" value={lang} onChange={(e) => setLang(e.target.value)}><option value="tr">{TURKCE_SECENEGI}</option><option value="tr-alt">{TURKCE_ALTYAZI_SECENEGI}</option><option value="en">{INGILIZCE_SECENEGI}</option><option value="bilinmiyor">{BILMIYORUM_SECENEGI}</option></select>
      </label>
      <button className="btn bg-white! text-ink!" disabled={busy}>{busy ? DENETLENIYOR_METNI : EKLE_IZLE_METNI}</button>
      <p className="text-[12px] text-white/80 @2xl:col-span-4">{VIDEO_EKLE_ACIKLAMASI}</p>
      {err && <p role="alert" className="rounded-md bg-[#fbdcd3] px-3 py-2 text-[13px] text-ink @2xl:col-span-4">{err}</p>}
    </form>
  );
}
