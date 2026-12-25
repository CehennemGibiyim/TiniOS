"use client";
import { useEffect, useState } from "react";
import { Icon } from "../bits";

/**
 * Metni tarayıcının konuşma senteziyle okur (Türkçe). Destek yoksa hiç görünmez.
 * Anlatım yereldir; bileşen kapanınca konuşma durur.
 */
export function SesliAnlatim({ metin }: { metin: string }) {
  const [konusuyor, setKonusuyor] = useState(false);
  const destek = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(
    () => () => {
      try {
        window.speechSynthesis?.cancel();
      } catch {}
    },
    [],
  );

  if (!destek) return null;

  const toggle = () => {
    if (konusuyor) {
      window.speechSynthesis.cancel();
      setKonusuyor(false);
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(metin);
    u.lang = "tr-TR";
    u.rate = 0.95;
    u.onend = () => setKonusuyor(false);
    u.onerror = () => setKonusuyor(false);
    setKonusuyor(true);
    window.speechSynthesis.speak(u);
  };

  return (
    <button type="button" className="btn btn-line shrink-0" onClick={toggle} aria-pressed={konusuyor}>
      <Icon name={konusuyor ? "stop" : "vol"} size={16} /> {konusuyor ? "Anlatımı durdur" : "Sesli anlatım"}
    </button>
  );
}
