"use client";
import { useEffect, useState } from "react";

export type VoiceInfo = {
  uri: string;
  name: string;
  lang: string;
  isTurkish: boolean;
};

export function listVoices(): VoiceInfo[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  return window.speechSynthesis
    .getVoices()
    .map((v) => ({
      uri: v.voiceURI,
      name: v.name,
      lang: v.lang,
      isTurkish: /^tr([-_]|$)/i.test(v.lang) || /turk/i.test(v.name),
    }))
    .sort((a, b) => Number(b.isTurkish) - Number(a.isTurkish) || a.lang.localeCompare(b.lang));
}

export function useVoices() {
  const [voices, setVoices] = useState<VoiceInfo[]>([]);
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    if (!supported) return;
    const update = () => setVoices(listVoices());
    const t0 = setTimeout(update, 0);
    window.speechSynthesis.addEventListener("voiceschanged", update);
    const t1 = setTimeout(update, 350);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      window.speechSynthesis.removeEventListener("voiceschanged", update);
    };
  }, [supported]);

  const turkish = voices.filter((v) => v.isTurkish);
  return {
    supported,
    voices,
    turkish,
    hasTurkish: turkish.length > 0,
    defaultUri: turkish[0]?.uri ?? voices[0]?.uri ?? "",
  };
}

export function stopSpeech() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel race
    }
  }
}

export function speakTurkish(
  text: string,
  opts: { voiceURI?: string; rate?: number; volume?: number; onEnd?: () => void },
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const all = window.speechSynthesis.getVoices();
    const chosen =
      (opts.voiceURI && all.find((v) => v.voiceURI === opts.voiceURI)) ||
      all.find((v) => /^tr([-_]|$)/i.test(v.lang)) ||
      all[0];
    if (chosen) u.voice = chosen;
    u.lang = chosen?.lang && /^tr/i.test(chosen.lang) ? chosen.lang : "tr-TR";
    u.rate = Math.min(1.5, Math.max(0.65, opts.rate ?? 1));
    u.volume = Math.min(1, Math.max(0, opts.volume ?? 0.9));
    if (opts.onEnd) {
      u.onend = () => opts.onEnd?.();
      u.onerror = () => opts.onEnd?.();
    }
    window.speechSynthesis.speak(u);
  } catch {
    opts.onEnd?.();
  }
}
