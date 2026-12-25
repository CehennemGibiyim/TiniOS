"use client";
import { useEffect } from "react";
import { yolda } from "@/lib/mode";

/** Servis işçisini yalnızca üretim derlemesinde kaydeder (PWA / çevrimdışı destek). */
export function SwKayit() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register(yolda("/sw.js")).catch(() => undefined);
  }, []);
  return null;
}
