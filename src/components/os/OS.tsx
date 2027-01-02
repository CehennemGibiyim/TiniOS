"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Account, DocTarget, Favorite, LibraryVideo, Measurement, Note, Organism, Selection, Stats } from "@/lib/types";
import { playOrganism, stop } from "@/lib/audio";
import { apiFetch } from "@/lib/localApi";
import { pencereDizilim } from "@/lib/diz";
import { CANLI_BULUNAMADI_METNI, ARSIVI_AC_METNI, OS_ADI, CANLI_ARA_MENU_METNI, DUVAR_KAGIDINI_DEGISTIR_METNI, TUMUNU_KUCULT_METNI, PENCERELERI_DIZ_METNI, UCBIRIMI_AC_METNI, AYARLAR_MENU_METNI, EKRAN_KORUYUCU_METNI, sonDinledigimiCalEtiketi, STATIK, bugunTarih, duvarURL, yolda, yerelHesapSil } from "@/lib/mode";
import { haftalikBildirimMetni, haftalikOzet, haftaninEnCokDinleneni, haftaninEnCokIzleneni, olayKaydet, sonDinlemeSluglari } from "@/lib/olay";
import { sonUygulamaKaydet } from "@/lib/son";
import { AddForm } from "../apps/AddForm";
import { Archive } from "../apps/Archive";
import { Atlas } from "../apps/Atlas";
import { Creature } from "../apps/Creature";
import { Documentary } from "../apps/Documentary";
import { Dossier } from "../apps/Dossier";
import { Files } from "../apps/Files";
import { Method } from "../apps/Method";
import { PetTalk } from "../apps/PetTalk";
import { FrekansAvci } from "../apps/FrekansAvci";
import { Radio } from "../apps/Radio";
import { Research } from "../apps/Research";
import { Settings as SettingsApp } from "../apps/Settings";
import { Station } from "../apps/Station";
import { Terminal } from "../apps/Terminal";
import { TreeOfLife } from "../apps/TreeOfLife";
import { APPS } from "./apps";
import { Boot } from "./Boot";
import { OsContext, type Api, type AppId, type Os, type Settings } from "./context";
import { Desktop } from "./Desktop";
import { Screensaver } from "./Screensaver";
import { StartMenu } from "./StartMenu";
import { Taskbar } from "./Taskbar";
import { Window, type Snap, type WinState } from "./Window";

const IDS = Object.keys(APPS) as AppId[];
const fresh = (openId?: AppId) => Object.fromEntries(IDS.map((id) => [id, { open: id === openId, min: false, max: false, rect: APPS[id].rect }])) as Record<AppId, WinState>;

function workspaceId() {
  const k = "tinios-alan";
  let v: string | null = null;
  try {
    v = localStorage.getItem(k);
  } catch {}
  if (!v) {
    v = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    try {
      localStorage.setItem(k, v);
    } catch {}
  }
  return v;
}

export function OS({ initial, deep, todaySlug, account }: { initial: Organism[]; deep: Selection | null; todaySlug: string; account: Account }) {
  const [organisms, setOrganisms] = useState(initial);
  const [notes, setNotes] = useState<Note[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [selection, setSelection] = useState<Selection>(deep ?? { kind: "arsiv", slug: todaySlug });
  const [docTarget, setDocTarget] = useState<DocTarget>(deep ?? { kind: "arsiv", slug: todaySlug });
  const [haritaOdak, setHaritaOdak] = useState<{ slug: string; n: number } | null>(null);
  const [wins, setWins] = useState(() => fresh(deep ? "canli" : undefined));
  const [order, setOrder] = useState<AppId[]>(() => [...IDS.filter((i) => i !== "canli"), "canli"]);
  const [start, setStart] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [preview, setPreview] = useState<Snap>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [boot, setBoot] = useState(true);
  const [saver, setSaver] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [settings, setAll] = useState<Settings>({ wallpaper: "orman", boot: true, calm: false, tema: "acik", hatirlatma: false, hazirBant: false, rozetSesOnay: false, rozetSesKisa: false, dokumHatirla: false, gunlukHedef: 0 });
  const desk = useRef<HTMLElement>(null);
  const winsRef = useRef(wins);
  useEffect(() => {
    winsRef.current = wins;
  }, [wins]);
  const ws = useRef("");
  const statsBusy = useRef(false);

  const api = useCallback<Api>(async (url, init) => {
    ws.current ||= workspaceId();
    const r = await apiFetch(url, { ...init, credentials: "same-origin", headers: { "content-type": "application/json", "x-workspace": ws.current } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((d as { error?: string }).error ?? "Sunucuya ulaşılamadı. Yeniden deneyin.");
    return d;
  }, []);

  const focus = useCallback((id: AppId) => setOrder((o) => (o[o.length - 1] === id ? o : [...o.filter((x) => x !== id), id])), []);
  const open = useCallback(
    (id: AppId) => {
      sonUygulamaKaydet(id);
      setWins((w) => ({ ...w, [id]: { ...w[id], open: true, min: false } }));
      focus(id);
      setStart(false);
      setMenu(null);
    },
    [focus],
  );
  const patch = useCallback((id: AppId, p: Partial<WinState>) => setWins((w) => ({ ...w, [id]: { ...w[id], ...p } })), []);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem("tinios-ayar") ?? "{}") as Partial<Settings>;
        setAll((s) => ({ ...s, ...saved }));
        const d = document.documentElement;
        if (saved.tema === "koyu") d.dataset.tema = "koyu";
        else delete d.dataset.tema;
        if (saved.calm) d.dataset.calm = "1";
        else delete d.dataset.calm;
      } catch {}
      if (document.documentElement.dataset.booted) setBoot(false);
      if (!deep && window.innerWidth >= 1024) open("agac");
    }, 0);
    api<{ organisms: Organism[]; notes: Note[]; favorites: Favorite[]; measurements: Measurement[] }>("/api/workspace")
      .then((d) => {
        setOrganisms(d.organisms);
        setNotes(d.notes);
        setFavorites(d.favorites);
        setMeasurements(d.measurements);
      })
      .catch((e: Error) => setToast(`Dosyalarınız yüklenemedi: ${e.message}`));
    return () => clearTimeout(t);
  }, [api, deep, open]);

  // Hatırlatmalar: izin verilmişse günde bir günün canlısı, pazarları haftalık özet.
  // Bildirim önce servis işçisi üzerinden denenir (mobil uyumu), olmazsa doğrudan.
  useEffect(() => {
    if (!settings.hatirlatma || typeof window === "undefined") return;
    const izinli = "Notification" in window && Notification.permission === "granted";
    const swDestekli = "serviceWorker" in navigator;
    if (!izinli && !swDestekli) return;
    const bugun = bugunTarih();
    const kilit = (k: string) => {
      try {
        if (localStorage.getItem(k) === bugun) return false;
        localStorage.setItem(k, bugun);
        return true;
      } catch {
        return false;
      }
    };
    const gonder = async (baslik: string, govde: string, slug: string | undefined, tag: string) => {
      try {
        if (swDestekli) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.showNotification(baslik, { body: govde, icon: yolda("/icons/icon-192.png"), tag, data: { slug } });
            return;
          }
        }
      } catch {}
      try {
        const n = new Notification(baslik, { body: govde, icon: yolda("/icons/icon-192.png"), tag });
        n.onclick = () => {
          window.focus();
          if (!slug) {
            try {
              if ("speechSynthesis" in window) {
                const u = new SpeechSynthesisUtterance(govde);
                u.lang = "tr-TR";
                u.rate = 0.95;
                window.speechSynthesis.speak(u);
              }
            } catch {}
          } else {
            setSelection({ kind: "arsiv", slug });
            setDocTarget({ kind: "arsiv", slug });
            open("canli");
            const o = organisms.find((x) => x.slug === slug);
            if (o) playOrganism(o);
          }
          n.close();
        };
      } catch {}
    };
    const zamanlar: ReturnType<typeof setTimeout>[] = [];
    if (todaySlug && kilit("tinios-hatirlatma-son")) {
      const o = organisms.find((x) => x.slug === todaySlug);
      zamanlar.push(setTimeout(() => void gonder("TınıOS — Günün canlısı", `${o?.name ?? "Günün canlısı"} bugün sizi bekliyor. Dinlemek için bildirime dokunun.`, todaySlug, "tinios-gunun-canlisi"), 4000));
    }
    if (new Date().getDay() === 0 && kilit("tinios-haftalik-son")) {
      const enCok = haftaninEnCokDinleneni();
      const enCokAdi = enCok ? organisms.find((x) => x.slug === enCok.slug)?.name : undefined;
      const enCokBelgesel = haftaninEnCokIzleneni();
      zamanlar.push(setTimeout(() => void (async () => {
        let belgeselAdi: string | undefined;
        if (enCokBelgesel) {
          try {
            const vids = await api<LibraryVideo[]>("/api/video");
            belgeselAdi = vids.find((v) => `${v.provider}:${v.id}` === enCokBelgesel.anahtar)?.title;
          } catch {}
        }
        await gonder("TınıOS — Haftalık özet", haftalikBildirimMetni(haftalikOzet(), enCokAdi, belgeselAdi), undefined, "tinios-haftalik-ozet");
      })(), 7000));
    }
    return () => zamanlar.forEach(clearTimeout);
  }, [settings.hatirlatma, todaySlug, organisms, open, api]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setStart((v) => !v);
      }
      if (e.key === "Escape") {
        setStart(false);
        setMenu(null);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const loadStats = useCallback(() => {
    if (statsBusy.current) return;
    statsBusy.current = true;
    setStatsError(null);
    apiFetch("/api/istatistik")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setStats(d);
      })
      .catch((e: Error) => {
        statsBusy.current = false;
        setStatsError(e.message || "Küresel sayılar alınamadı.");
      });
  }, []);

  const bootDone = useCallback(() => {
    try {
      sessionStorage.setItem("tinios-acik", "1");
    } catch {}
    document.documentElement.dataset.booted = "1";
    setBoot(false);
  }, []);
  const exitSaver = useCallback(() => setSaver(false), []);

  const sorted = useMemo(() => [...organisms].sort((a, b) => a.peak - b.peak || a.id - b.id), [organisms]);
  const os = useMemo<Os>(() => {
    const show: Os["show"] = (sel, opts) => {
      setSelection(sel);
      setDocTarget(sel);
      const url = sel.kind === "arsiv" ? `?canli=${sel.slug}` : sel.id ? `?tur=${sel.id}` : `?ad=${encodeURIComponent(sel.latin ?? "")}`;
      history.replaceState(null, "", url);
      if (!opts?.stay) open("canli");
      if (opts?.sound && sel.kind === "arsiv") {
        const o = organisms.find((x) => x.slug === sel.slug);
        if (o) playOrganism(o);
      }
    };
    const openDocumentary: Os["openDocumentary"] = (target) => {
      setDocTarget({ ...target, focus: true });
      open("belgesel");
    };
    const haritadaGoster: Os["haritadaGoster"] = (slug) => {
      setSelection({ kind: "arsiv", slug });
      setDocTarget({ kind: "arsiv", slug });
      setHaritaOdak({ slug, n: Date.now() });
      open("arsiv");
    };
    const haritaOdakTemizle: Os["haritaOdakTemizle"] = () => setHaritaOdak(null);
    return {
      account,
      todaySlug,
      logout: async () => {
        stop();
        if (STATIK) yerelHesapSil();
        else await fetch(yolda("/api/auth/cikis"), { method: "POST", credentials: "same-origin" }).catch(() => undefined);
        try {
          localStorage.removeItem("tinios-alan");
          sessionStorage.removeItem("tinios-acik");
        } catch {}
        // Tam sayfa yenileme kasıtlı: giriş durumu ve kişisel arşiv yeniden okunmalı.
        window.location.href = yolda("/giris");
      },
      organisms: sorted,
      notes, favorites, measurements, selection, docTarget, haritaOdak, stats, statsError, loadStats, settings, api, open, show, openDocumentary, haritadaGoster, haritaOdakTemizle,
      say: setToast,
      close: (id) => patch(id, { open: false }),
      setSettings: (p) =>
        setAll((s) => {
          const next = { ...s, ...p };
          try {
            localStorage.setItem("tinios-ayar", JSON.stringify(next));
          } catch {}
          const d = document.documentElement;
          d.dataset.wall = next.wallpaper;
          if (next.calm) d.dataset.calm = "1";
          else delete d.dataset.calm;
          if (next.tema === "koyu") d.dataset.tema = "koyu";
          else delete d.dataset.tema;
          return next;
        }),
      toggleFavorite: (f) => {
        const on = !favorites.some((x) => x.ref === f.ref);
        const before = favorites;
        setFavorites((list) => (on ? [f, ...list] : list.filter((x) => x.ref !== f.ref)));
        api("/api/favorites", { method: "PUT", body: JSON.stringify({ ...f, on }) }).catch((e: Error) => {
          setFavorites(before);
          setToast(e.message);
        });
      },
      addNote: async (ref, label, body) => {
        const n = await api<Note>("/api/notes", { method: "POST", body: JSON.stringify({ ref, label, body }) });
        setNotes((x) => [n, ...x]);
      },
      deleteNote: (id) => {
        const before = notes;
        setNotes((x) => x.filter((n) => n.id !== id));
        api(`/api/notes/${id}`, { method: "DELETE" }).catch((e: Error) => {
          setNotes(before);
          setToast(e.message);
        });
      },
      saveMeasurement: async (m) => {
        try {
          const row = await api<Measurement>("/api/measurements", { method: "POST", body: JSON.stringify(m) });
          setMeasurements((x) => [row, ...x]);
          olayKaydet("olcum");
          setToast("Ölçüm Dosyalarım’a kaydedildi.");
        } catch (e) {
          setToast((e as Error).message);
        }
      },
      deleteMeasurement: (id) => {
        const before = measurements;
        setMeasurements((x) => x.filter((n) => n.id !== id));
        api(`/api/measurements/${id}`, { method: "DELETE" }).catch((e: Error) => {
          setMeasurements(before);
          setToast(e.message);
        });
      },
      addOrganism: (o) => {
        setOrganisms((x) => [...x, o]);
        olayKaydet("canli");
        patch("ekle", { open: false });
        show({ kind: "arsiv", slug: o.slug });
        setToast(`${o.name} arşive eklendi.`);
      },
      removeOrganism: (o) => {
        api(`/api/organisms/${o.id}`, { method: "DELETE" })
          .then(() => {
            stop();
            setOrganisms((x) => x.filter((y) => y.id !== o.id));
            setNotes((x) => x.filter((n) => n.ref !== `o:${o.slug}`));
            setFavorites((x) => x.filter((n) => n.ref !== `o:${o.slug}`));
            patch("canli", { open: false });
            setSelection({ kind: "arsiv", slug: todaySlug });
            history.replaceState(null, "", "/");
            setToast(`${o.name} silindi.`);
          })
          .catch((e: Error) => setToast(e.message));
      },
      reboot: () => {
        stop();
        try {
          sessionStorage.removeItem("tinios-acik");
        } catch {}
        delete document.documentElement.dataset.booted;
        setWins(fresh(window.innerWidth >= 1024 ? "agac" : undefined));
        setStart(false);
        setBoot(true);
      },
      resetWindows: () => setWins((w) => ({ ...fresh("ayarlar"), agac: { ...w.agac, rect: APPS.agac.rect, max: false } })),
      dizPencereler: () => {
        const alan = desk.current?.getBoundingClientRect();
        if (!alan || alan.width < 200 || alan.height < 200) return;
        const simdiki = winsRef.current;
        const ids = IDS.filter((id) => simdiki[id]?.open && !simdiki[id]?.min);
        if (!ids.length) return;
        const rects = pencereDizilim(ids, alan.width, alan.height);
        setWins((w) => {
          const next = { ...w };
          for (const id of ids) if (rects[id]) next[id] = { ...next[id], rect: rects[id], max: false, min: false };
          return next;
        });
        setToast(`${ids.length} açık pencere dizildi.`);
      },
      screensaver: () => setSaver(true),
    };
  }, [account, organisms, sorted, notes, favorites, measurements, selection, docTarget, haritaOdak, stats, statsError, loadStats, settings, api, open, patch, todaySlug]);

  const sonDinlenenSlug = sonDinlemeSluglari()[0];
  const sonDinlenen = sonDinlenenSlug ? organisms.find((o) => o.slug === sonDinlenenSlug) : undefined;
  const visible = order.filter((id) => wins[id].open && !wins[id].min);
  const focused = visible[visible.length - 1] ?? null;
  const running = IDS.filter((id) => wins[id].open);
  const current = selection.kind === "arsiv" ? sorted.find((o) => o.slug === selection.slug) : null;
  const docCurated = docTarget.kind === "arsiv" ? sorted.find((o) => o.slug === docTarget.slug) : null;
  const docTitle = docCurated?.name ?? docTarget.label ?? (docTarget.kind === "dunya" ? docTarget.latin : null);
  const titleOf = (id: AppId) =>
    id === "canli" ? (current?.name ?? (selection.kind === "dunya" ? (selection.label ?? selection.latin ?? "Tür dosyası") : "Canlı"))
    : id === "belgesel" ? (docTitle && docTarget.focus ? `Belgesel · ${docTitle}` : "Belgesel")
    : APPS[id].label;

  const content: Record<AppId, () => ReactNode> = {
    agac: () => <TreeOfLife />,
    canli: () =>
      selection.kind === "dunya" ? <Dossier key={`${selection.id ?? selection.latin}`} sel={selection} />
      : current ? <Creature key={current.id} o={current} />
      : <div className="p-6"><p>{CANLI_BULUNAMADI_METNI}</p><button type="button" className="btn mt-3" onClick={() => open("arsiv")}>{ARSIVI_AC_METNI}</button></div>,
    belgesel: () => <Documentary target={docTarget} />,
    arsiv: () => <Archive />,
    atlas: () => <Atlas />,
    radyo: () => <Radio />,
    istasyon: () => <Station />,
    dil: () => <PetTalk />,
    avci: () => <FrekansAvci />,
    arastirma: () => <Research />,
    dosyalar: () => <Files />,
    terminal: () => <Terminal />,
    ekle: () => <AddForm />,
    ayarlar: () => <SettingsApp />,
    yontem: () => <Method />,
  };

  const taskApp = (id: AppId) => {
    if (focused === id && !start) patch(id, { min: true });
    else open(id);
  };
  const minimizeAll = () => setWins((w) => Object.fromEntries(IDS.map((i) => [i, { ...w[i], min: true }])) as Record<AppId, WinState>);
  const nextWall = { orman: "okyanus", okyanus: "mikro", mikro: "dalga", dalga: "orman", ozel: "orman" } as const;
  const item = "block w-full px-4 py-2 text-left text-[13px] font-medium hover:bg-wash";

  return (
    <OsContext.Provider value={os}>
      <div className="flex h-dvh flex-col overflow-hidden">
        <div className="flex h-7 shrink-0 items-center justify-center bg-[#0b1a12] text-[12px] font-semibold text-white lg:hidden">
          <h1 style={{ fontStretch: "118%" }}>{OS_ADI}</h1>
        </div>
        <main ref={desk} className="relative min-h-0 flex-1 overflow-hidden" onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("[role=menu]")) setMenu(null); }}>
          <div className="wall absolute inset-0" aria-hidden="true" style={settings.wallpaper === "dalga" ? { backgroundImage: "none" } : { backgroundImage: duvarURL(settings.wallpaper) }}>
            <Waves />
            <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-black/10 to-black/30" />
          </div>
          <Desktop todaySlug={todaySlug} onContext={(x, y) => setMenu({ x, y })} />
          {running.map((id) => (
            <Window key={id} id={id} title={titleOf(id)} win={wins[id]} active={focused === id} z={order.indexOf(id) + 1} desk={desk} onFocus={() => focus(id)} onPatch={(p) => patch(id, p)} onPreview={setPreview} scrollKey={id === "canli" ? titleOf(id) : id}>
              {content[id]()}
            </Window>
          ))}
          {preview && <div className="pointer-events-none absolute z-40 rounded-xl border-2 border-white/80 bg-white/20" style={preview === "tam" ? { inset: 8 } : { top: 8, bottom: 8, width: "calc(50% - 12px)", [preview === "sol" ? "left" : "right"]: 8 }} />}
          {start && <StartMenu onClose={() => setStart(false)} />}
          {toast && <p role="status" className="absolute bottom-3 right-3 z-[65] max-w-[min(360px,90%)] rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-xl ring-1 ring-white/15">{toast}</p>}
        </main>
        <Taskbar running={running} focused={focused} startOpen={start} onStart={() => setStart((v) => !v)} onHome={() => { setStart(false); minimizeAll(); }} onApp={taskApp} />
      </div>
      {menu && (
        <div role="menu" className="fixed z-[80] w-56 overflow-hidden rounded-lg bg-pane py-1 shadow-2xl ring-1 ring-black/10" style={{ left: Math.min(menu.x, window.innerWidth - 232), top: Math.min(menu.y, window.innerHeight - 260) }}>
          <button type="button" role="menuitem" className={item} onClick={() => { setMenu(null); setStart(true); }}>{CANLI_ARA_MENU_METNI}</button>
          <button type="button" role="menuitem" className={item} onClick={() => { setMenu(null); os.setSettings({ wallpaper: nextWall[settings.wallpaper] }); }}>{DUVAR_KAGIDINI_DEGISTIR_METNI}</button>
          {sonDinlenen && <button type="button" role="menuitem" className={item} onClick={() => { setMenu(null); os.show({ kind: "arsiv", slug: sonDinlenen.slug }, { sound: true }); }}>{sonDinledigimiCalEtiketi(sonDinlenen.name)}</button>}
          <button type="button" role="menuitem" className={item} onClick={() => { setMenu(null); minimizeAll(); }}>{TUMUNU_KUCULT_METNI}</button>
          <button type="button" role="menuitem" className={item} onClick={() => { setMenu(null); os.dizPencereler(); }}>{PENCERELERI_DIZ_METNI}</button>
          <button type="button" role="menuitem" className={item} onClick={() => { setMenu(null); open("terminal"); }}>{UCBIRIMI_AC_METNI}</button>
          <button type="button" role="menuitem" className={item} onClick={() => { setMenu(null); setSaver(true); }}>{EKRAN_KORUYUCU_METNI}</button>
          <button type="button" role="menuitem" className={item} onClick={() => { setMenu(null); open("ayarlar"); }}>{AYARLAR_MENU_METNI}</button>
        </div>
      )}
      {saver && <Screensaver onExit={exitSaver} />}
      {boot && <Boot onDone={bootDone} />}
    </OsContext.Provider>
  );
}

function Waves() {
  return (
    <svg className="wall-waves absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 1200 600">
      {Array.from({ length: 14 }, (_, i) => {
        const y = 24 + i * 43;
        const n = 2 + i * 1.7;
        const d = Array.from({ length: 241 }, (_, k) => `${k ? "L" : "M"}${k * 5} ${(y + Math.sin((k / 240) * n * 6.2832) * 13).toFixed(1)}`).join("");
        return <path key={i} d={d} fill="none" stroke="#2e6f55" strokeWidth={2} vectorEffect="non-scaling-stroke" />;
      })}
    </svg>
  );
}
