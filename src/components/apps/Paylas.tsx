"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useOs } from "../os/context";
import { BAGLANTI_KOPYALANAMADI_METNI, KAPAT_METNI, KOD_URETILIYOR_METNI, KOPYALANDI_METNI, paylasimKoduEtiketi, QR_ACIKLAMASI, QR_ILE_PAYLAS_METNI, qrKoduEtiketi } from "@/lib/mode";
import { BAGLANTI_KOPYALA_METNI } from "@/lib/harita";

/**
 * Canlı dosyasını QR kodla paylaşma: kod tarayıcıdan üretilir, hiçbir veri
 * dışarı gitmez. Telefon kamerası kodu okuyup aynı canlıya götürür.
 */
export function PaylasQR({ url, baslik }: { url: string; baslik: string }) {
  const os = useOs();
  const [acik, setAcik] = useState(false);
  const [qrDurum, setQrDurum] = useState<{ url: string; data: string } | null>(null);
  const [kopyalandi, setKopyalandi] = useState(false);

  useEffect(() => {
    if (!acik) return;
    let dead = false;
    QRCode.toDataURL(url, { width: 280, margin: 2, color: { dark: "#0b1a12", light: "#ffffff" } })
      .then((d) => {
        if (!dead) setQrDurum({ url, data: d });
      })
      .catch(() => undefined);
    return () => {
      dead = true;
    };
  }, [acik, url]);

  const qr = acik && qrDurum?.url === url ? qrDurum.data : null;

  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 2000);
    } catch {
      os.say(BAGLANTI_KOPYALANAMADI_METNI);
    }
  };

  return (
    <>
      <button type="button" className="btn btn-line shrink-0" onClick={() => setAcik(true)} aria-haspopup="dialog">
        {QR_ILE_PAYLAS_METNI}
      </button>
      {acik && (
        <div
          className="fixed inset-0 z-[90] grid place-items-center bg-black/55 p-4"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAcik(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label={paylasimKoduEtiketi(baslik)} className="w-[min(340px,94vw)] rounded-3xl bg-pane p-5 text-center text-ink shadow-2xl">
            <p className="text-[17px] font-bold">{baslik}</p>
            <p className="mt-1 text-[13px] text-soft">{QR_ACIKLAMASI}</p>
            <div className="mx-auto mt-3 grid size-64 place-items-center rounded-2xl bg-white p-2 ring-1 ring-line">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element -- QR data URL tarayicidan uretilir
                <img src={qr} alt={qrKoduEtiketi(baslik)} width={248} height={248} />
              ) : <span className="text-[13px] text-soft">{KOD_URETILIYOR_METNI}</span>}
            </div>
            <p className="mt-3 break-all text-[12px] text-soft">{url}</p>
            <div className="mt-3 flex justify-center gap-2">
              <button type="button" className="btn" onClick={() => void kopyala()}>{kopyalandi ? KOPYALANDI_METNI : BAGLANTI_KOPYALA_METNI}</button>
              <button type="button" className="btn btn-line" onClick={() => setAcik(false)}>{KAPAT_METNI}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
