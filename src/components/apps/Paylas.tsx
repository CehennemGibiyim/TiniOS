"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useOs } from "../os/context";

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
      os.say("Bağlantı kopyalanamadı; adresi elle kopyalayın.");
    }
  };

  return (
    <>
      <button type="button" className="btn btn-line shrink-0" onClick={() => setAcik(true)} aria-haspopup="dialog">
        QR ile paylaş
      </button>
      {acik && (
        <div
          className="fixed inset-0 z-[90] grid place-items-center bg-black/55 p-4"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAcik(false);
          }}
        >
          <div role="dialog" aria-modal="true" aria-label={`${baslik} paylaşım kodu`} className="w-[min(340px,94vw)] rounded-3xl bg-pane p-5 text-center text-ink shadow-2xl">
            <p className="text-[17px] font-bold">{baslik}</p>
            <p className="mt-1 text-[13px] text-soft">Telefon kamerasıyla okutun; aynı canlı dosyası açılır.</p>
            <div className="mx-auto mt-3 grid size-64 place-items-center rounded-2xl bg-white p-2 ring-1 ring-line">
              {qr ? <img src={qr} alt={`${baslik} bağlantısının QR kodu`} width={248} height={248} /> : <span className="text-[13px] text-soft">Kod üretiliyor…</span>}
            </div>
            <p className="mt-3 break-all text-[12px] text-soft">{url}</p>
            <div className="mt-3 flex justify-center gap-2">
              <button type="button" className="btn" onClick={() => void kopyala()}>{kopyalandi ? "Kopyalandı" : "Bağlantıyı kopyala"}</button>
              <button type="button" className="btn btn-line" onClick={() => setAcik(false)}>Kapat</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
