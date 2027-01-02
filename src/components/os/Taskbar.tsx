"use client";
import { useRef, useState } from "react";
import { setVolume, stop, useAudio } from "@/lib/audio";
import { komutAyrıştır } from "@/lib/komut";
import { haftalikBildirimMetni, haftalikOzet, haftaninEnCokDinleneni, haftaninEnCokIzleneni, sonDinlemeSluglari } from "@/lib/olay";
import { aciliyorDuyurusu, anlasilamadiDuyurusu, belgeselAciliyorDuyurusu, BUGUNUN_CANLISI_BULUNAMADI_METNI, bugununCanlisiDuyurusu, rastgeleSecimDuyurusu, SES_DURDURULDU_METNI, SON_DINLEME_YOK_METNI, yenidenCaliniyorDuyurusu, ANA_EKRAN_ETIKETI, BASLAT_ETIKETI, BASLAT_MENUSU_ETIKETI, CIKIS_YAP_METNI, GIRIS_YAP_KAYIT_METNI, GOREV_CUBUGU_ETIKETI, HESAP_AYARLARI_METNI, HESAP_MENUSU_ETIKETI, OS_ADI, KAYIT_CALIYOR_METNI, RADYODA_AC_BASLIGI, SAAT_AYARLAR_ETIKETI, SES_DUZEYI_METNI, SESI_DURDUR_ETIKETI, SESLI_KOMUT_DINLENIYOR_ETIKETI, SESLI_KOMUT_ETIKETI, SESLI_KOMUT_IPUCU_METNI, YUKLENIYOR_METNI, canliSayisiMetni, yolda } from "@/lib/mode";
import { ARA_ETIKETI, ARA_IPUCU_METNI } from "@/lib/harita";
import { fmt } from "@/lib/freq";
import { Icon } from "../bits";
import { AppIcon, APPS, PINNED } from "./apps";
import { useOs, type AppId } from "./context";
import { useClock } from "./Desktop";

type Props = { running: AppId[]; focused: AppId | null; startOpen: boolean; onStart: () => void; onHome: () => void; onApp: (id: AppId) => void };

export function Taskbar({ running, focused, startOpen, onStart, onHome, onApp }: Props) {
  const os = useOs();
  const au = useAudio();
  const clock = useClock();
  const [volume, setOpen] = useState(false);
  const [hesapAc, setHesapAc] = useState(false);
  const icons = [...PINNED, ...running.filter((id) => !PINNED.includes(id))];
  const btn = "grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/15";

  return (
    <footer className="relative z-[70] flex h-[60px] shrink-0 items-center gap-1 bg-[#0b1a12]/95 px-2 text-white lg:h-14">
      <button type="button" onClick={onStart} aria-expanded={startOpen} aria-label={BASLAT_ETIKETI} className={`${btn} lg:hidden ${startOpen ? "bg-white/20" : ""}`}><Icon name="search" size={20} /></button>
      <button type="button" onClick={onHome} aria-label={ANA_EKRAN_ETIKETI} className={`${btn} lg:hidden`}><Icon name="home" size={22} /></button>

      <div className="hidden w-[250px] min-w-0 items-center lg:flex">
        {au.key && <NowPlaying />}
      </div>

      <nav aria-label={GOREV_CUBUGU_ETIKETI} className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] lg:justify-center">
        <button type="button" onClick={onStart} aria-expanded={startOpen} aria-label={BASLAT_MENUSU_ETIKETI} className={`hidden h-11 shrink-0 items-center gap-2 rounded-lg px-3 font-bold hover:bg-white/15 lg:flex ${startOpen ? "bg-white/20" : "bg-white/10"}`}>
          <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#2fa36b" /><path d="M4 16c2-9 4-9 6 0s3.500 9 5 0 2.500-9 3.700 0 2 9 3 0 1.500-7 2.300 0 1.500 4 4 0" fill="none" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" /></svg>
          <span style={{ fontStretch: "118%" }}>{OS_ADI}</span>
        </button>
        <button type="button" onClick={onStart} className="hidden h-10 w-32 shrink-0 items-center gap-2 rounded-full bg-white/10 px-3 text-[13px] text-white/80 hover:bg-white/20 xl:flex" aria-label={ARA_ETIKETI} title={ARA_IPUCU_METNI}>
          <Icon name="search" size={15} /> {ARA_ETIKETI}
        </button>
        {icons.map((id) => {
          const open = running.includes(id);
          return (
            <button key={id} type="button" onClick={() => onApp(id)} aria-label={APPS[id].label} title={APPS[id].label} aria-current={focused === id || undefined} className={`relative ${btn} ${focused === id ? "bg-white/15" : ""} ${open ? "" : "max-lg:hidden"}`}>
              <AppIcon app={id} size={32} />
              {open && <span className={`absolute bottom-0 h-[3px] rounded-full ${focused === id ? "w-5 bg-[#86dcb0]" : "w-2 bg-white/60"}`} />}
            </button>
          );
        })}
      </nav>

      <div className="flex shrink-0 items-center justify-end gap-1 lg:w-[250px]">
        {au.key && (
          <button type="button" onClick={stop} aria-label={SESI_DURDUR_ETIKETI} className="grid size-10 place-items-center rounded-full bg-needle lg:hidden"><Icon name="stop" size={15} fill /></button>
        )}
        <SesliKomut />
        <div className="relative">
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={volume} aria-label={SES_DUZEYI_METNI} className={btn}><Icon name="vol" size={20} /></button>
          {volume && (
            <div className="absolute bottom-[54px] right-0 flex w-52 items-center gap-2 rounded-xl bg-[#0b1a12] p-3 shadow-xl ring-1 ring-white/15">
              <input type="range" min={0} max={1} step={0.01} value={au.volume} onChange={(e) => setVolume(+e.target.value)} aria-label={SES_DUZEYI_METNI} className="min-w-0 flex-1" />
              <span className="w-9 text-right text-[12px] tabular-nums">%{Math.round(au.volume * 100)}</span>
            </div>
          )}
        </div>
        <div className="relative mr-1">
          <button
            type="button"
            onClick={() => { setHesapAc((v) => !v); setOpen(false); }}
            aria-expanded={hesapAc}
            aria-label={`Hesap: ${os.account.name}`}
            className={`flex h-10 items-center gap-2 rounded-full py-1 pl-1 pr-2 sm:pr-3 ${hesapAc ? "bg-white/20" : "bg-white/10 hover:bg-white/15"}`}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-bold text-white ring-1 ring-white/30" aria-hidden="true">
              {os.account.name.charAt(0).toLocaleUpperCase("tr")}
            </span>
            <span className="hidden max-w-28 truncate text-[13px] font-semibold sm:block">{os.account.name}</span>
          </button>
          {hesapAc && (
            <div className="absolute bottom-[54px] right-0 w-64 rounded-xl bg-[#0b1a12] p-3 shadow-[0_16px_48px_rgb(0_0_0/0.5)] ring-1 ring-white/15" role="menu" aria-label={HESAP_MENUSU_ETIKETI}>
              <p className="truncate text-[15px] font-bold">{os.account.name}</p>
              <p className="mb-2 truncate text-[12px] text-white/70">
                {os.account.guest ? "Misafir oturumu — verileriniz yalnızca bu tarayıcıda saklanır." : os.account.email}
              </p>
              {os.account.guest ? (
                <div className="grid gap-2">
                  <a href={yolda("/giris")} className="btn w-full justify-center" role="menuitem">{GIRIS_YAP_KAYIT_METNI}</a>
                  <button type="button" className="w-full rounded-lg bg-white/10 px-3 py-2 text-[14px] font-semibold text-white hover:bg-white/15" role="menuitem" onClick={() => void os.logout()}>
                    {CIKIS_YAP_METNI}
                  </button>
                </div>
              ) : (
                <div className="grid gap-2">
                  <button type="button" className="w-full rounded-lg bg-white/10 px-3 py-2 text-[14px] font-semibold text-white hover:bg-white/15" role="menuitem" onClick={() => { setHesapAc(false); os.open("ayarlar"); }}>
                    {HESAP_AYARLARI_METNI}
                  </button>
                  <button type="button" className="btn w-full justify-center" role="menuitem" onClick={() => void os.logout()}>
                    {CIKIS_YAP_METNI}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        <button type="button" onClick={() => os.open("ayarlar")} className="rounded-lg px-2 py-1 text-right leading-tight hover:bg-white/15" aria-label={SAAT_AYARLAR_ETIKETI}>
          <span className="block text-[13px] font-semibold tabular-nums">{clock.time || "--:--"}</span>
          <span className="hidden text-[11px] text-white/75 lg:block">{canliSayisiMetni(os.organisms.length)}</span>
        </button>
      </div>
    </footer>
  );
}

function NowPlaying() {
  const os = useOs();
  const au = useAudio();
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg bg-white/10 py-1 pl-1 pr-3">
      <button type="button" onClick={stop} aria-label={SESI_DURDUR_ETIKETI} className="grid size-9 shrink-0 place-items-center rounded-full bg-needle"><Icon name="stop" size={14} fill /></button>
      <button type="button" onClick={() => os.open("radyo")} className="min-w-0 text-left" title={RADYODA_AC_BASLIGI}>
        <span className="block truncate text-[12px] text-white/80">{au.label}</span>
        <span className="block text-[14px] font-bold leading-tight tabular-nums">{au.hz ? fmt(au.hz) : au.loading ? YUKLENIYOR_METNI : KAYIT_CALIYOR_METNI}</span>
      </button>
    </div>
  );
}

/* ---- Sesli komut: konuşmayı eyleme çevirir; destek yoksa görünmez ---- */

type Tanima = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function tanimaSinifi(): (new () => Tanima) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Tanima; webkitSpeechRecognition?: new () => Tanima };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function SesliKomut() {
  const os = useOs();
  const [dinliyor, setDinliyor] = useState(false);
  const tanima = useRef<Tanima | null>(null);
  const destek = tanimaSinifi() !== null;

  if (!destek) return null;

  const baslat = () => {
    if (dinliyor) {
      tanima.current?.stop();
      return;
    }
    const Sinif = tanimaSinifi();
    if (!Sinif) return;
    const t = new Sinif();
    tanima.current = t;
    t.lang = "tr-TR";
    t.interimResults = false;
    t.maxAlternatives = 1;
    t.onresult = (e) => {
      const metin = e.results[0]?.[0]?.transcript ?? "";
      const k = komutAyrıştır(metin, os.organisms);
      if (k.tur === "canli") {
        os.show({ kind: "arsiv", slug: k.slug }, { sound: true });
        os.say(aciliyorDuyurusu(metin, k.ad));
      } else if (k.tur === "uygulama" && k.id in APPS) {
        os.open(k.id as AppId);
        os.say(aciliyorDuyurusu(metin, k.ad));
      } else if (k.tur === "son-dinleme") {
        const slug = sonDinlemeSluglari()[0];
        const o = slug ? os.organisms.find((x) => x.slug === slug) : undefined;
        if (o) {
          os.show({ kind: "arsiv", slug: o.slug }, { sound: true });
          os.say(yenidenCaliniyorDuyurusu(metin, o.name));
        } else os.say(SON_DINLEME_YOK_METNI);
      } else if (k.tur === "rastgele") {
        const o = os.organisms[Math.floor(Math.random() * os.organisms.length)];
        if (o) {
          os.show({ kind: "arsiv", slug: o.slug }, { sound: true });
          os.say(rastgeleSecimDuyurusu(metin, o.name));
        }
      } else if (k.tur === "bugunun-canlisi") {
        const o = os.todaySlug ? os.organisms.find((x) => x.slug === os.todaySlug) : undefined;
        if (o) {
          os.show({ kind: "arsiv", slug: o.slug }, { sound: true });
          os.say(bugununCanlisiDuyurusu(metin, o.name));
        } else os.say(BUGUNUN_CANLISI_BULUNAMADI_METNI);
      } else if (k.tur === "haftalik-ozet") {
        void (async () => {
          const enCok = haftaninEnCokDinleneni();
          const enCokAdi = enCok ? os.organisms.find((x) => x.slug === enCok.slug)?.name : undefined;
          const enCokBelgesel = haftaninEnCokIzleneni();
          let belgeselAdi: string | undefined;
          if (enCokBelgesel) {
            try {
              const vids = await os.api<{ provider: string; id: string; title: string }[]>("/api/video");
              belgeselAdi = vids.find((v) => `${v.provider}:${v.id}` === enCokBelgesel.anahtar)?.title;
            } catch {}
          }
          const metin2 = haftalikBildirimMetni(haftalikOzet(), enCokAdi, belgeselAdi);
          try {
            if ("speechSynthesis" in window) {
              window.speechSynthesis.cancel();
              const u = new SpeechSynthesisUtterance(metin2);
              u.lang = "tr-TR";
              u.rate = 0.95;
              window.speechSynthesis.speak(u);
            }
            os.say(metin2);
          } catch {
            os.say(metin2);
          }
        })();
      } else if (k.tur === "belgesel") {
        os.open("belgesel");
        os.say(belgeselAciliyorDuyurusu(metin));
      } else if (k.tur === "durdur") {
        stop();
        os.say(SES_DURDURULDU_METNI);
      } else {
        os.say(anlasilamadiDuyurusu(metin));
      }
    };
    t.onerror = (e) => {
      os.say(e.error === "not-allowed" ? "Mikrofon izni verilmedi; sesli komut çalışmadı." : "Sesli komut çalışmadı; bir kez daha deneyin.");
    };
    t.onend = () => setDinliyor(false);
    setDinliyor(true);
    try {
      t.start();
    } catch {
      setDinliyor(false);
    }
  };

  return (
    <button
      type="button"
      onClick={baslat}
      aria-pressed={dinliyor}
      aria-label={dinliyor ? SESLI_KOMUT_DINLENIYOR_ETIKETI : SESLI_KOMUT_ETIKETI}
      title={SESLI_KOMUT_IPUCU_METNI}
      className={`grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/15 ${dinliyor ? "animate-pulse bg-needle hover:bg-needle" : ""}`}
    >
      <Icon name="mic" size={20} fill={dinliyor} />
    </button>
  );
}
