"use client";
import { useEffect, useState } from "react";
import { getBuffer, playBuffer, stop } from "@/lib/audio";
import { fmt } from "@/lib/freq";
import { BOLGESINDE_ETIKETI, BU_SES_ETIKETI, DAHA_PES_OLAN_ETIKETI, DUELLO_A_ETIKETI, DUELLO_B_ETIKETI, ZIRVESI_ETIKETI, AVCI_BASLIGI, AVCI_ACIKLAMASI, AVCI_SORU_YOK_NOTU, DOGRU_ETIKETI, YANLIS_ETIKETI, SERI_ETIKETI, EN_IYI_SERI_ETIKETI, PUANI_SIFIRLA_METNI, A_SESINI_CAL_METNI, B_SESINI_CAL_METNI, DUELLO_A_SESI, DUELLO_B_SESI, DURDUR_METNI, DUELLO_SORUSU_METNI, DOGRU_UNLEMI_METNI, DEGIL_METNI, SONRAKI_SORU_METNI, BOLGE_SECENEKLERI_ETIKETI, DUELLO_SECENEKLERI_ETIKETI, OYUN_KIPI_ETIKETI, PUAN_DURUMU_ETIKETI, ROZETLER_ETIKETI, SECENEKLER_ETIKETI } from "@/lib/mode";
import { ZONES, type Zone } from "@/lib/freq";
import {
  ROZETLER,
  SIFIR_PUAN,
  acilanRozetler,
  duelloUret,
  puanGuncelle,
  puanOku,
  puanYaz,
  soruUret,
  type AvciModu,
  type AvciPuan,
  type DuelloSoru,
  type Soru,
} from "@/lib/avci";
import type { Organism } from "@/lib/types";
import { Icon, Thumb } from "../bits";
import { useOs } from "../os/context";

const BANTLAR: Zone[] = ["infra", "ses", "ultra"];

/** Frekans Avcısı: sesi dinleyip canlıyı, bölgeyi ya da düelloda daha pes olanı tahmin etme oyunu. */
export function FrekansAvci() {
  const os = useOs();
  const [mod, setMod] = useState<AvciModu>("tani");
  const [soru, setSoru] = useState<Soru | null>(() => soruUret(os.organisms));
  const [duello, setDuello] = useState<DuelloSoru | null>(() => duelloUret(os.organisms));
  const [secim, setSecim] = useState<number | Zone | null>(null);
  const [puan, setPuan] = useState<AvciPuan>(() => puanOku());
  const [caliniyor, setCaliniyor] = useState(false);

  useEffect(() => () => stop(), []);

  const cal = (o: Organism, etiket: string) => {
    stop();
    setCaliniyor(true);
    void playBuffer("avci", etiket, null, () => getBuffer(o, "kayit"))
      .catch(() => os.say("Ses açılamadı. Bağlantınızı kontrol edip yeniden deneyin."))
      .finally(() => setCaliniyor(false));
  };

  const yeni = (m: AvciModu) => {
    stop();
    setMod(m);
    setSecim(null);
    setSoru(soruUret(os.organisms));
    setDuello(duelloUret(os.organisms));
  };

  const cevapla = (deger: number | Zone) => {
    if (secim !== null) return;
    let dogruMu = false;
    if (mod === "tani" && soru) dogruMu = deger === soru.dogru.id;
    else if (mod === "bant" && soru) dogruMu = deger === soru.bant;
    else if (mod === "duello" && duello) dogruMu = deger === duello.dahaPesId;
    else return;
    setSecim(deger);
    const p = puanGuncelle(puan, dogruMu);
    setPuan(p);
    puanYaz(p);
  };

  const sifirla = () => {
    setPuan(SIFIR_PUAN);
    puanYaz(SIFIR_PUAN);
  };

  const hazirDegil = mod === "duello" ? !duello : !soru;
  if (hazirDegil) {
    return (
      <div className="grid content-start gap-4 p-4 @md:p-6">
        <h2 className="text-[20px] font-bold">{AVCI_BASLIGI}</h2>
        <p>{AVCI_SORU_YOK_NOTU}</p>
      </div>
    );
  }

  const dogruMu =
    secim !== null &&
    ((mod === "tani" && soru ? secim === soru.dogru.id : false) ||
      (mod === "bant" && soru ? secim === soru.bant : false) ||
      (mod === "duello" && duello ? secim === duello.dahaPesId : false));

  const halka = (dogruSecenek: boolean, secildi: boolean) =>
    secim === null ? "" : dogruSecenek ? "ring-2 ring-[#1d7a4d]" : secildi ? "ring-2 ring-[#c0392b]" : "opacity-55";

  return (
    <div className="grid content-start gap-4 p-4 @md:p-6">
      <header className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] font-bold leading-tight">{AVCI_BASLIGI}</h2>
          <p className="text-[13px] text-soft">{AVCI_ACIKLAMASI}</p>
        </div>
        <dl className="flex gap-2 text-center text-[12px]" aria-label={PUAN_DURUMU_ETIKETI}>
          {([[DOGRU_ETIKETI, puan.dogru], [YANLIS_ETIKETI, puan.yanlis], [SERI_ETIKETI, puan.seri], [EN_IYI_SERI_ETIKETI, puan.enIyi]] as const).map(([etiket, v]) => (
            <div key={etiket} className="rounded-lg bg-wash px-2.5 py-1.5">
              <dd className="text-[16px] font-bold leading-none tabular-nums">{v}</dd>
              <dt className="mt-0.5 font-semibold text-soft">{etiket}</dt>
            </div>
          ))}
        </dl>
      </header>

      <div className="flex flex-wrap items-center gap-1.5" aria-label={ROZETLER_ETIKETI}>
        <span className="mr-1 text-[12px] font-bold uppercase tracking-wide text-soft">{ROZETLER_ETIKETI}</span>
        {ROZETLER.map((r) => {
          const acik = acilanRozetler(puan).some((x) => x.id === r.id);
          return (
            <span
              key={r.id}
              title={`${r.ad}: ${r.aciklama}${acik ? " (kazanıldı)" : ""}`}
              className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${acik ? "bg-ink text-white" : "bg-wash text-soft"}`}
            >
              {r.ad}
            </span>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={OYUN_KIPI_ETIKETI}>
        {([["tani", "Sesi tanı"], ["bant", "Bölgeyi bil"], ["duello", "Düello"]] as const).map(([m, etiket]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mod === m}
            onClick={() => yeni(m)}
            className={`rounded-full px-4 py-2 text-[14px] font-semibold ${mod === m ? "bg-ink text-white" : "bg-wash text-ink hover:bg-line"}`}
          >
            {etiket}
          </button>
        ))}
        <button type="button" className="link ml-auto text-[13px] font-semibold" onClick={sifirla}>{PUANI_SIFIRLA_METNI}</button>
      </div>

      {mod === "duello" && duello ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn px-4 py-2.5" onClick={() => cal(duello.a, DUELLO_A_SESI)} disabled={caliniyor}>
              <Icon name="play" /> {A_SESINI_CAL_METNI}
            </button>
            <button type="button" className="btn px-4 py-2.5" onClick={() => cal(duello.b, DUELLO_B_SESI)} disabled={caliniyor}>
              <Icon name="play" /> {B_SESINI_CAL_METNI}
            </button>
            <button type="button" className="btn btn-line" onClick={() => stop()}>{DURDUR_METNI}</button>
            <p className="text-[13px] text-soft">{DUELLO_SORUSU_METNI}</p>
          </div>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={DUELLO_SECENEKLERI_ETIKETI}>
            {([["A", duello.a], ["B", duello.b]] as const).map(([harf, o]) => (
              <button
                key={harf}
                type="button"
                disabled={secim !== null}
                onClick={() => cevapla(o.id)}
                className={`rounded-2xl bg-wash p-4 text-left hover:bg-line disabled:cursor-default disabled:hover:bg-wash ${halka(duello.dahaPesId === o.id, secim === o.id)}`}
              >
                <span className="block text-[26px] font-bold leading-none">{harf}</span>
                <span className="mt-1 block text-[13px] text-soft">{secim === null ? "Sesini dinleyip seçin" : `${o.name} · ${fmt(o.peak)}`}</span>
              </button>
            ))}
          </div>
        </>
      ) : soru ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn px-5 py-3 text-[15px]" onClick={() => cal(soru.dogru, "Frekans Avcısı — bilinmeyen ses")} disabled={caliniyor}>
              <Icon name="play" /> {caliniyor ? "Çalınıyor…" : "Sesi çal"}
            </button>
            <button type="button" className="btn btn-line" onClick={() => stop()}>{DURDUR_METNI}</button>
            <p className="text-[13px] text-soft">
              {mod === "tani" ? "Bu ses hangi canlıya ait?" : "Bu ses hangi frekans bölgesinde?"}
            </p>
          </div>

          {mod === "tani" ? (
            <ul className="grid grid-cols-2 gap-2" aria-label={SECENEKLER_ETIKETI}>
              {soru.siklar.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    disabled={secim !== null}
                    onClick={() => cevapla(o.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl bg-wash p-2 text-left hover:bg-line disabled:cursor-default disabled:hover:bg-wash ${halka(soru.dogru.id === o.id, secim === o.id)}`}
                  >
                    <Thumb src={o.thumb ?? o.image} name={o.name} size={44} />
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-semibold">{o.name}</span>
                      <span className="block truncate text-[12px] italic text-soft">{o.latin}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label={BOLGE_SECENEKLERI_ETIKETI}>
              {BANTLAR.map((z) => (
                <button
                  key={z}
                  type="button"
                  disabled={secim !== null}
                  onClick={() => cevapla(z)}
                  className={`rounded-xl p-3 text-left disabled:cursor-default ${halka(z === soru.bant, secim === z)}`}
                  style={{ background: ZONES[z].tint }}
                >
                  <span className="block text-[16px] font-bold" style={{ color: ZONES[z].color }}>{ZONES[z].label}</span>
                  <span className="mt-0.5 block text-[13px] text-ink/75">{ZONES[z].hint}</span>
                </button>
              ))}
            </div>
          )}
        </>
      ) : null}

      {secim !== null && (
        <div className="grid gap-3" role="status">
          <p className={`rounded-xl px-4 py-3 text-[15px] font-semibold ${dogruMu ? "bg-[#d5ecdf] text-[#0a4f35]" : "bg-[#fbdcd3] text-[#8b2209]"}`}>
            {dogruMu ? DOGRU_UNLEMI_METNI : DEGIL_METNI}
            {mod === "duello" && duello ? (
              <>
                {DUELLO_A_ETIKETI} <strong>{duello.a.name}</strong> ({fmt(duello.a.peak)}) {DUELLO_B_ETIKETI} <strong>{duello.b.name}</strong> ({fmt(duello.b.peak)}. {DAHA_PES_OLAN_ETIKETI}{" "}
                <strong>{duello.dahaPesId === duello.a.id ? duello.a.name : duello.b.name}</strong>.
              </>
            ) : soru ? (
              <>
                {BU_SES_ETIKETI} <strong>{soru.dogru.name}</strong> ({soru.dogru.latin}) {ZIRVESI_ETIKETI} {fmt(soru.dogru.peak)},{" "}
                {ZONES[soru.bant].label.toLocaleLowerCase("tr")} {BOLGESINDE_ETIKETI}
              </>
            ) : null}
          </p>
          <div>
            <button type="button" className="btn" onClick={() => yeni(mod)}>{SONRAKI_SORU_METNI}</button>
          </div>
        </div>
      )}
    </div>
  );
}
