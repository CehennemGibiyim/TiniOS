"use client";
import { useEffect, useState } from "react";
import { playOrganism, stop, useAudio } from "@/lib/audio";
import { count, short, ZONES, zoneOf } from "@/lib/freq";
import { useResolvedImage } from "@/lib/medya-remote";
import type { Organism } from "@/lib/types";
import { Icon, Thumb } from "../bits";
import { GUNLUK_HEDEF_ETIKETI, GUNLUK_HEDEF_ILERLEMESI_ETIKETI, gunlukHedefDurumu, gunlukHedefOrani, KESIF_YOLUN_BASLIGI, SIRADAKI_ETIKETI, YOL_TAMAMLANDI_METNI, TAMAMLANANLAR_ETIKETI, DINLEME_PROFILIN_BASLIGI, HENUZ_DINLEME_YOK_METNI, BASKIN_BOLGENIZ_ETIKETI, SON_7_GUN_BASLIGI, HENUZ_HAREKET_YOK_METNI, EN_COK_DINLEDIGINIZ_ETIKETI, DINLEME_KATEGORI_ETIKETI, BELGESEL_KATEGORI_ETIKETI, OLCUM_KATEGORI_ETIKETI, YENI_CANLI_KATEGORI_ETIKETI, KARSILASTIRMA_KATEGORI_ETIKETI, SON_DINLEDIKLERIN_BASLIGI, BUGUNUN_CANLISI_BASLIGI, ACILABILEN_CANLI_TUR_ADI_ETIKETI, ALINAMADI_METNI, AGACTAN_KARINCAYA_METNI, dinlemeSayisiMetni, gorevSayisiEtiketi, hareketSayisiMetni, kezSayisiMetni, sesiniCalEtiketi, tanesininSesKaydiVarMetni, SESI_DURDUR_ETIKETI, BILESENLER_ETIKETI, BOLGE_DAGILIMI_ETIKETI, KESIF_YOLU_ILERLEMESI_ETIKETI, MASAUSTU_UYGULAMALARI_ETIKETI, yolda } from "@/lib/mode";
import { HARITADA_GOSTER_METNI, canliHaritaEtiketi } from "@/lib/harita";
import { AppIcon, APPS, DESKTOP } from "./apps";
import { useOs } from "./context";
import { dinlemeSayaclari } from "@/lib/dinleme";
import { bugunkuDinlemeSayisi, haftalikOzet, haftaninEnCokDinleneni, sonDinlemeSluglari } from "@/lib/olay";
import { dinlemeProfili } from "@/lib/profil";
import { GOREVLER, gorevDurumu, sonrakiGorev, yolSnapshot } from "@/lib/yol";

export function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const t = setInterval(tick, 10000);
    return () => clearInterval(t);
  }, []);
  return {
    time: now ? now.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : "",
    date: now ? now.toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" }) : "",
  };
}

/** Keşif yolu bileşeni: görev ilerlemesi mevcut kayıtlardan türetilir. */
function KesifYoluKarti() {
  const os = useOs();
  const snap = yolSnapshot({ favori: os.favorites.length, not: os.notes.length, olcum: os.measurements.length, canlilar: os.organisms });
  const durum = gorevDurumu(snap);
  const tamamSayi = durum.filter((d) => d.tamam).length;
  const sonraki = sonrakiGorev(snap);
  const bitti = durum.filter((d) => d.tamam).map((d) => d.gorev.ad);
  return (
    <div className="rounded-2xl bg-[#0b1a12]/75 p-4 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md">
      <p className="text-[12px] text-white/80">{KESIF_YOLUN_BASLIGI}</p>
      <p className="mt-0.5 text-[18px] font-bold leading-tight">
        {gorevSayisiEtiketi(tamamSayi, GOREVLER.length)}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={tamamSayi} aria-valuemin={0} aria-valuemax={GOREVLER.length} aria-label={KESIF_YOLU_ILERLEMESI_ETIKETI}>
        <div className="h-full rounded-full bg-[#86dcb0] transition-[width]" style={{ width: `${Math.round((tamamSayi / GOREVLER.length) * 100)}%` }} />
      </div>
      {sonraki ? (
        <p className="mt-2 text-[13px] leading-snug text-white/85">
          {SIRADAKI_ETIKETI} <b className="text-white">{sonraki.ad}</b> — {sonraki.aciklama}
        </p>
      ) : (
        <p className="mt-2 text-[13px] leading-snug text-white/85">{YOL_TAMAMLANDI_METNI}</p>
      )}
      {bitti.length > 0 && <p className="mt-1.5 text-[12px] leading-snug text-white/65">{TAMAMLANANLAR_ETIKETI} {bitti.join(" · ")}</p>}
    </div>
  );
}


/** Günlük dinleme hedefi: bugünün dinleme sayısı hedefe karşı ilerleme çubuğunda. */
function GunlukHedefKarti() {
  const os = useOs();
  const hedef = os.settings.gunlukHedef;
  if (!hedef) return null;
  const bugun = bugunkuDinlemeSayisi();
  return (
    <div className="rounded-2xl bg-[#0b1a12]/75 p-4 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md">
      <p className="text-[12px] text-white/80">{GUNLUK_HEDEF_ETIKETI}</p>
      <p className="mt-0.5 text-[18px] font-bold leading-tight">{gunlukHedefDurumu(bugun, hedef)}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={bugun} aria-valuemin={0} aria-valuemax={hedef} aria-label={GUNLUK_HEDEF_ILERLEMESI_ETIKETI}>
        <div className="h-full rounded-full bg-[#86dcb0] transition-[width]" style={{ width: `${Math.round(gunlukHedefOrani(bugun, hedef) * 100)}%` }} />
      </div>
    </div>
  );
}


/** Dinleme profili: hangi frekans bölgesinde ne kadar dinlediğiniz. */
function DinlemeProfiliKarti() {
  const os = useOs();
  const profil = dinlemeProfili(dinlemeSayaclari(), os.organisms);
  const enCokCanli = profil.enCok ? os.organisms.find((o) => o.slug === profil.enCok!.slug) : undefined;
  return (
    <div className="rounded-2xl bg-[#0b1a12]/75 p-4 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md">
      <p className="text-[12px] text-white/80">{DINLEME_PROFILIN_BASLIGI}</p>
      {profil.toplam === 0 ? (
        <p className="mt-1 text-[13px] leading-snug text-white/85">
          {HENUZ_DINLEME_YOK_METNI}
        </p>
      ) : (
        <>
          <p className="mt-0.5 text-[18px] font-bold leading-tight">
            {dinlemeSayisiMetni(count(profil.toplam))}
            {profil.baskin && (
              <span className="text-[13px] font-semibold" style={{ color: ZONES[profil.baskin].light }}>
                {" "}{BASKIN_BOLGENIZ_ETIKETI} {ZONES[profil.baskin].label}
              </span>
            )}
          </p>
          <ul className="mt-2 grid gap-1.5" aria-label={BOLGE_DAGILIMI_ETIKETI}>
            {(["infra", "ses", "ultra"] as const).map((z) => (
              <li key={z} className="flex items-center gap-2 text-[12px]">
                <span className="w-[74px] shrink-0 text-white/80">{ZONES[z].label}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/20">
                  <span className="block h-full transition-[width]" style={{ width: `${Math.round((profil.bolgeler[z] / profil.toplam) * 100)}%`, background: ZONES[z].light }} />
                </span>
                <span className="w-8 shrink-0 text-right font-semibold tabular-nums">{count(profil.bolgeler[z])}</span>
              </li>
            ))}
          </ul>
          {enCokCanli && (
            <p className="mt-2 text-[12px] leading-snug text-white/75">
              {EN_COK_DINLEDIGINIZ_ETIKETI} <span className="font-semibold text-white">{enCokCanli.name}</span> ({count(profil.enCok!.adet)} kez) · {count(profil.cesit)} farklı canlı
            </p>
          )}
        </>
      )}
    </div>
  );
}


/** Son 7 gün özeti: kaydedilen olaylardan üretilir. */
function HaftalikOzetKarti() {
  const os = useOs();
  const ozet = haftalikOzet();
  const enCok = haftaninEnCokDinleneni();
  const enCokCanli = enCok ? os.organisms.find((o) => o.slug === enCok.slug) : undefined;
  const satirlar = (
    [
      ["dinleme", DINLEME_KATEGORI_ETIKETI],
      ["belgesel", BELGESEL_KATEGORI_ETIKETI],
      ["olcum", OLCUM_KATEGORI_ETIKETI],
      ["canli", YENI_CANLI_KATEGORI_ETIKETI],
      ["karsilastirma", KARSILASTIRMA_KATEGORI_ETIKETI],
    ] as const
  ).filter(([k]) => ozet[k] > 0);
  return (
    <div className="rounded-2xl bg-[#0b1a12]/75 p-4 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md">
      <p className="text-[12px] text-white/80">{SON_7_GUN_BASLIGI}</p>
      {ozet.toplam === 0 ? (
        <p className="mt-1 text-[13px] leading-snug text-white/85">
          {HENUZ_HAREKET_YOK_METNI}
        </p>
      ) : (
        <>
          <p className="mt-0.5 text-[18px] font-bold leading-tight">{hareketSayisiMetni(count(ozet.toplam))}</p>
          {enCokCanli && enCok && (
            <p className="mt-1.5 text-[12px] leading-snug text-white/75">
              {EN_COK_DINLEDIGINIZ_ETIKETI} <span className="font-semibold text-white">{enCokCanli.name}</span> {kezSayisiMetni(count(enCok.adet))}
            </p>
          )}
          <p className="mt-2 flex flex-wrap gap-1.5">
            {satirlar.map(([k, ad]) => (
              <span key={k} className="rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-semibold">
                {ad} {count(ozet[k])}
              </span>
            ))}
          </p>
        </>
      )}
    </div>
  );
}


/** Son dinlediklerim: olay günlüğünden, tek dokunuşla yeniden dinleme. */
function SonDinlediklerimKarti() {
  const os = useOs();
  const au = useAudio();
  const liste = sonDinlemeSluglari()
    .map((slug) => os.organisms.find((o) => o.slug === slug))
    .filter((o): o is Organism => !!o);
  if (!liste.length) return null;
  return (
    <div className="rounded-2xl bg-[#0b1a12]/75 p-4 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md">
      <p className="text-[12px] text-white/80">{SON_DINLEDIKLERIN_BASLIGI}</p>
      <ul className="mt-1.5 grid gap-1">
        {liste.map((o) => {
          const on = !!au.key?.endsWith(`:${o.slug}`);
          return (
            <li key={o.id} className="flex items-center gap-2">
              <button type="button" onClick={() => os.show({ kind: "arsiv", slug: o.slug })} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1 py-1 text-left hover:bg-white/10">
                <Thumb src={o.thumb} name={o.name} size={34} hz={o.peak} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold leading-tight">{o.name}</span>
                  <span className="block text-[11px] font-medium tabular-nums" style={{ color: ZONES[zoneOf(o.peak)].light }}>{short(o)}</span>
                </span>
              </button>
              <button type="button" aria-label={on ? `${o.name} sesini durdur` : `${o.name} sesini çal`} onClick={() => (on ? stop() : playOrganism(o))} className="grid size-9 shrink-0 place-items-center rounded-full bg-needle">
                <Icon name={on ? "stop" : "play"} size={15} fill />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Desktop({ todaySlug, onContext }: { todaySlug: string; onContext: (x: number, y: number) => void }) {
  const os = useOs();
  const au = useAudio();
  const clock = useClock();
  const today = os.organisms.find((o) => o.slug === todaySlug);
  const { loadStats } = os;
  useEffect(() => {
    loadStats();
  }, [loadStats]);
  const glass = "rounded-2xl bg-[#0b1a12]/75 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md";
  const playing = today && au.key?.endsWith(`:${today.slug}`);
  const todayFoto = useResolvedImage(today?.image ?? null, today?.imagePage, today?.name ?? "");

  return (
    <div
      className="absolute inset-0 flex flex-col gap-4 overflow-y-auto p-4 lg:flex-row lg:items-start lg:justify-between lg:overflow-hidden"
      onContextMenu={(e) => {
        if ((e.target as HTMLElement).closest("button, a")) return;
        e.preventDefault();
        onContext(e.clientX, e.clientY);
      }}
    >
      <div className="order-1 text-center text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.7)] lg:hidden">
        <p className="text-[56px] font-bold leading-none tabular-nums">{clock.time || "\u00a0"}</p>
        <p className="text-[14px]">{clock.date || "\u00a0"}</p>
      </div>

      <nav aria-label={MASAUSTU_UYGULAMALARI_ETIKETI} className="order-2 lg:order-1 lg:h-full">
        <ul className="grid grid-cols-4 gap-y-3 lg:h-full lg:auto-cols-[92px] lg:grid-flow-col lg:grid-cols-none lg:grid-rows-[repeat(auto-fill,92px)] lg:content-start lg:gap-x-1 lg:gap-y-0">
          {DESKTOP.map((id) => (
            <li key={id} className="flex justify-center">
              <button type="button" onClick={() => os.open(id)} className="flex w-[84px] flex-col items-center gap-1.5 rounded-lg px-1 py-2 text-white hover:bg-white/15 focus-visible:bg-white/15">
                <AppIcon app={id} size={50} />
                <span className="text-center text-[12px] font-semibold leading-tight [text-shadow:0_1px_4px_rgb(0_0_0/0.9)]">{APPS[id].label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <aside aria-label={BILESENLER_ETIKETI} className="order-3 grid content-start gap-3 lg:order-2 lg:hidden lg:max-h-full lg:w-[288px] lg:overflow-y-auto xl:grid">
        <div className={`${glass} hidden p-4 lg:block`}>
          <p className="text-[48px] font-bold leading-none tabular-nums" style={{ fontStretch: "115%" }}>{clock.time || "\u00a0"}</p>
          <p className="mt-1 text-[13px] text-white/85">{clock.date || "\u00a0"}</p>
        </div>
        {today && (
          <div className={`${glass} overflow-hidden`}>
            <button type="button" onClick={() => os.show({ kind: "arsiv", slug: today.slug })} className="block w-full text-left">
              {todayFoto.src && !todayFoto.broken && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={todayFoto.src} alt="" className="h-36 w-full object-cover" onError={todayFoto.onError} />
              )}
              <span className="block px-4 pt-3 text-[12px] text-white/80">{BUGUNUN_CANLISI_BASLIGI}</span>
              <span className="block px-4 text-[18px] font-bold leading-tight">{today.name}</span>
            </button>
            <div className="px-4 pt-1">
              <button type="button" aria-label={canliHaritaEtiketi(today.name)} onClick={() => os.haritadaGoster(today.slug)} className="rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold hover:bg-white/20">{HARITADA_GOSTER_METNI}</button>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-1">
              <span className="text-[24px] font-bold tabular-nums" style={{ color: ZONES[zoneOf(today.peak)].light }}>{short(today)}</span>
              <button type="button" aria-label={playing ? SESI_DURDUR_ETIKETI : sesiniCalEtiketi(today.name)} onClick={() => (playing ? stop() : playOrganism(today))} className="grid size-11 place-items-center rounded-full bg-needle">
                <Icon name={playing ? "stop" : "play"} fill />
              </button>
            </div>
          </div>
        )}
        <KesifYoluKarti />
        <DinlemeProfiliKarti />
        <GunlukHedefKarti />
        <HaftalikOzetKarti />
        <SonDinlediklerimKarti />
        <button type="button" onClick={() => os.open("agac")} className={`${glass} p-4 text-left hover:bg-[#0b1a12]/90`}>
          <span className="block text-[12px] text-white/80">{ACILABILEN_CANLI_TUR_ADI_ETIKETI}</span>
          <span className="block min-h-9 text-[28px] font-bold leading-tight tabular-nums">{os.stats ? count(os.stats.known) : os.statsError ? ALINAMADI_METNI : "…"}</span>
          <span className="block text-[12px] text-white/80">{os.stats ? tanesininSesKaydiVarMetni(count(os.stats.recorded)) : AGACTAN_KARINCAYA_METNI}</span>
        </button>
      </aside>
    </div>
  );
}
