"use client";
import { useEffect, useState } from "react";
import { getBuffer, playBuffer, stop } from "@/lib/audio";
import { fmt } from "@/lib/freq";
import { ZONES, type Zone } from "@/lib/freq";
import { SIFIR_PUAN, puanGuncelle, puanOku, puanYaz, soruUret, type AvciModu, type AvciPuan, type Soru } from "@/lib/avci";
import { Icon, Thumb } from "../bits";
import { useOs } from "../os/context";

const BANTLAR: Zone[] = ["infra", "ses", "ultra"];

/** Frekans Avcısı: sesi dinleyip canlıyı ya da frekans bölgesini tahmin etme oyunu. */
export function FrekansAvci() {
  const os = useOs();
  const [mod, setMod] = useState<AvciModu>("tani");
  const [soru, setSoru] = useState<Soru | null>(() => soruUret(os.organisms));
  const [secim, setSecim] = useState<number | Zone | null>(null);
  const [puan, setPuan] = useState<AvciPuan>(() => puanOku());
  const [caliniyor, setCaliniyor] = useState(false);

  useEffect(() => () => stop(), []);

  const cal = () => {
    if (!soru) return;
    stop();
    setCaliniyor(true);
    void playBuffer("avci", "Frekans Avcısı — bilinmeyen ses", null, () => getBuffer(soru.dogru, "kayit"))
      .catch(() => os.say("Ses açılamadı. Bağlantınızı kontrol edip yeniden deneyin."))
      .finally(() => setCaliniyor(false));
  };

  const yeni = (m: AvciModu) => {
    stop();
    setMod(m);
    setSecim(null);
    setSoru(soruUret(os.organisms));
  };

  const cevapla = (deger: number | Zone) => {
    if (!soru || secim !== null) return;
    const dogruMu = mod === "tani" ? deger === soru.dogru.id : deger === soru.bant;
    setSecim(deger);
    const p = puanGuncelle(puan, dogruMu);
    setPuan(p);
    puanYaz(p);
  };

  const sifirla = () => {
    setPuan(SIFIR_PUAN);
    puanYaz(SIFIR_PUAN);
  };

  if (!soru) {
    return (
      <div className="grid content-start gap-4 p-4 @md:p-6">
        <h2 className="text-[20px] font-bold">Frekans Avcısı</h2>
        <p>Kaydı ve görseli olan yeterli canlı bulunamadığı için soru üretilemiyor.</p>
      </div>
    );
  }

  const dogruMu = secim !== null && (mod === "tani" ? secim === soru.dogru.id : secim === soru.bant);

  return (
    <div className="grid content-start gap-4 p-4 @md:p-6">
      <header className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] font-bold leading-tight">Frekans Avcısı</h2>
          <p className="text-[13px] text-soft">Sesi dinleyin, canlıyı ya da bölgesini tahmin edin. Kulak + hafıza çalışır.</p>
        </div>
        <dl className="flex gap-2 text-center text-[12px]" aria-label="Puan durumu">
          {([["Doğru", puan.dogru], ["Yanlış", puan.yanlis], ["Seri", puan.seri], ["En iyi seri", puan.enIyi]] as const).map(([etiket, v]) => (
            <div key={etiket} className="rounded-lg bg-wash px-2.5 py-1.5">
              <dd className="text-[16px] font-bold leading-none tabular-nums">{v}</dd>
              <dt className="mt-0.5 font-semibold text-soft">{etiket}</dt>
            </div>
          ))}
        </dl>
      </header>

      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Oyun kipi">
        {([["tani", "Sesi tanı"], ["bant", "Bölgeyi bil"]] as const).map(([m, etiket]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mod === m}
            onClick={() => yeni(m)}
            className={`rounded-full px-4 py-2 text-[14px] font-semibold ${mod === m ? "bg-ink text-white" : "bg-wash text-ink hover:bg-[#dde8e0]"}`}
          >
            {etiket}
          </button>
        ))}
        <button type="button" className="link ml-auto text-[13px] font-semibold" onClick={sifirla}>Puanı sıfırla</button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn px-5 py-3 text-[15px]" onClick={cal} disabled={caliniyor}>
          <Icon name="play" /> {caliniyor ? "Çalınıyor…" : "Sesi çal"}
        </button>
        <button type="button" className="btn btn-line" onClick={() => stop()}>Durdur</button>
        <p className="text-[13px] text-soft">
          {mod === "tani" ? "Bu ses hangi canlıya ait?" : "Bu ses hangi frekans bölgesinde?"}
        </p>
      </div>

      {mod === "tani" ? (
        <ul className="grid grid-cols-2 gap-2" aria-label="Seçenekler">
          {soru.siklar.map((o) => {
            const secildi = secim === o.id;
            const dogruSecenek = soru.dogru.id === o.id;
            const halka = secim === null ? "" : dogruSecenek ? "ring-2 ring-[#1d7a4d]" : secildi ? "ring-2 ring-[#c0392b]" : "opacity-55";
            return (
              <li key={o.id}>
                <button
                  type="button"
                  disabled={secim !== null}
                  onClick={() => cevapla(o.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl bg-wash p-2 text-left hover:bg-[#dde8e0] disabled:cursor-default disabled:hover:bg-wash ${halka}`}
                >
                  <Thumb src={o.thumb ?? o.image} name={o.name} size={44} />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold">{o.name}</span>
                    <span className="block truncate text-[12px] italic text-soft">{o.latin}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Bölge seçenekleri">
          {BANTLAR.map((z) => {
            const secildi = secim === z;
            const halka = secim === null ? "" : z === soru.bant ? "ring-2 ring-[#1d7a4d]" : secildi ? "ring-2 ring-[#c0392b]" : "opacity-55";
            return (
              <button
                key={z}
                type="button"
                disabled={secim !== null}
                onClick={() => cevapla(z)}
                className={`rounded-xl p-3 text-left disabled:cursor-default ${halka}`}
                style={{ background: ZONES[z].tint }}
              >
                <span className="block text-[16px] font-bold" style={{ color: ZONES[z].color }}>{ZONES[z].label}</span>
                <span className="mt-0.5 block text-[13px] text-ink/75">{ZONES[z].hint}</span>
              </button>
            );
          })}
        </div>
      )}

      {secim !== null && (
        <div className="grid gap-3" role="status">
          <p className={`rounded-xl px-4 py-3 text-[15px] font-semibold ${dogruMu ? "bg-[#d5ecdf] text-[#0a4f35]" : "bg-[#fbdcd3] text-[#8b2209]"}`}>
            {dogruMu ? "Doğru! " : "Değil. "}
            Bu ses <strong>{soru.dogru.name}</strong> ({soru.dogru.latin}) — zirvesi {fmt(soru.dogru.peak)},{" "}
            {ZONES[soru.bant].label.toLocaleLowerCase("tr")} bölgesinde.
          </p>
          <div>
            <button type="button" className="btn" onClick={() => yeni(mod)}>Sonraki soru</button>
          </div>
        </div>
      )}
    </div>
  );
}
