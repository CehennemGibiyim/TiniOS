"use client";
import { useState } from "react";
import { FAVORILER_BASLIGI, BASLAT_ARA_YER_TUTUCU, BASLAT_MENUSU_ETIKETI, CANLI_ARA_ETIKETI, CIKIS_YAP_METNI, EKRAN_KORUYUCU_METNI, GIRIS_YAP_METNI, MENUYU_KAPAT_ETIKETI, SON_KULLANILANLAR_BASLIGI, YENIDEN_BASLAT_METNI, yolda } from "@/lib/mode";
import { Results } from "../apps/search";
import { Icon, Thumb } from "../bits";
import { AppIcon, APPS, DESKTOP } from "./apps";
import { selectionOf, useOs, type AppId } from "./context";
import { sonUygulamalar } from "@/lib/son";

export function StartMenu({ onClose }: { onClose: () => void }) {
  const os = useOs();
  const [q, setQ] = useState("");
  const open = (id: AppId) => {
    os.open(id);
    onClose();
  };
  return (
    <div role="dialog" aria-label={BASLAT_MENUSU_ETIKETI} className="absolute inset-0 z-[60] flex flex-col bg-pane lg:inset-auto lg:bottom-2 lg:left-1/2 lg:h-[min(640px,calc(100%-16px))] lg:w-[600px] lg:-translate-x-1/2 lg:rounded-2xl lg:shadow-[0_20px_60px_rgb(0_0_0/0.5)]">
      <div className="flex items-center gap-2 p-3">
        <input autoFocus type="search" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder={BASLAT_ARA_YER_TUTUCU} aria-label={CANLI_ARA_ETIKETI} />
        <button type="button" aria-label={MENUYU_KAPAT_ETIKETI} onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-md hover:bg-wash"><Icon name="close" /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {q.trim() ? (
          <Results q={q} onPicked={onClose} />
        ) : (
          <div className="grid gap-5">
            {sonUygulamalar().filter((id) => id in APPS).length > 0 && (
              <section>
                <h3 className="text-[13px] font-bold">{SON_KULLANILANLAR_BASLIGI}</h3>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {sonUygulamalar()
                    .filter((id) => id in APPS)
                    .map((id) => (
                      <li key={id}>
                        <button type="button" onClick={() => open(id as AppId)} className="flex items-center gap-2 rounded-full bg-wash py-1 pl-1 pr-3 text-[13px] font-semibold hover:bg-line">
                          <AppIcon app={id as AppId} size={28} />{APPS[id as AppId].label}
                        </button>
                      </li>
                    ))}
                </ul>
              </section>
            )}
            <ul className="grid grid-cols-4 gap-1 sm:grid-cols-5">
              {DESKTOP.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => open(id)} className="flex w-full flex-col items-center gap-1.5 rounded-lg py-2 hover:bg-wash">
                    <AppIcon app={id} size={44} />
                    <span className="text-center text-[12px] font-semibold leading-tight">{APPS[id].label}</span>
                  </button>
                </li>
              ))}
            </ul>
            {os.favorites.length > 0 && (
              <section>
                <h3 className="text-[13px] font-bold">{FAVORILER_BASLIGI}</h3>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {os.favorites.slice(0, 12).map((f) => (
                    <li key={f.ref}>
                      <button type="button" onClick={() => { const s = selectionOf(f.ref, f.label); if (s) os.show(s); onClose(); }} className="flex items-center gap-2 rounded-full bg-wash py-1 pl-1 pr-3 text-[13px] font-semibold hover:bg-line">
                        <Thumb src={f.thumb} name={f.label} size={28} />{f.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line p-2">
        <span className="mr-auto flex min-w-0 items-center gap-2 pl-1">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-bold text-white" aria-hidden="true">{os.account.name.charAt(0).toLocaleUpperCase("tr")}</span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[13px] font-semibold">{os.account.name}</span>
            <span className="block truncate text-[11px] text-soft">{os.account.guest ? "Misafir" : os.account.email}</span>
          </span>
          {os.account.guest ? (
            <>
              <a className="link ml-1 text-[13px] font-semibold" href={yolda("/giris")}>{GIRIS_YAP_METNI}</a>
              <button type="button" className="btn btn-line ml-1" onClick={() => void os.logout()}>{CIKIS_YAP_METNI}</button>
            </>
          ) : (
            <button type="button" className="btn btn-line ml-1" onClick={() => void os.logout()}>{CIKIS_YAP_METNI}</button>
          )}
        </span>
        <button type="button" className="btn btn-line" onClick={() => { onClose(); os.screensaver(); }}><Icon name="screen" size={16} />{EKRAN_KORUYUCU_METNI}</button>
        <button type="button" className="btn btn-line" onClick={() => { onClose(); os.reboot(); }}><Icon name="power" size={16} />{YENIDEN_BASLAT_METNI}</button>
      </div>
    </div>
  );
}
