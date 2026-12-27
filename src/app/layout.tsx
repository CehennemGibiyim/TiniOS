import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import "@/lib/mode";
import { yolda } from "@/lib/mode";
import { SwKayit } from "@/components/SwKayit";
import "./globals.css";

export const metadata: Metadata = {
  title: "TınıOS: canlıların frekans işletim sistemi",
  description: "Ağaçtan karıncaya, bakteriden balinaya bütün canlıları gezin; frekanslarını dinleyin, ölçün ve kime ne faydası olduğunu kaynaklarıyla araştırın.",
  manifest: yolda("/manifest.webmanifest"),
  icons: { icon: yolda("/icon.svg"), apple: yolda("/icons/icon-192.png") },
  appleWebApp: { capable: true, title: "TınıOS", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#0b1a12" };

const FLAGS = `try{var d=document.documentElement,s=JSON.parse(localStorage.getItem("tinios-ayar")||"{}");d.dataset.wall=s.wallpaper||"orman";if(s.calm)d.dataset.calm="1";if(s.tema==="koyu")d.dataset.tema="koyu";if(s.boot===false||sessionStorage.getItem("tinios-acik"))d.dataset.booted="1"}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className="antialiased">
        <Script id="tinios-flags" strategy="beforeInteractive">{FLAGS}</Script>
        <SwKayit />
        {children}
      </body>
    </html>
  );
}
