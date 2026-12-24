import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "TınıOS: canlıların frekans işletim sistemi",
  description: "Ağaçtan karıncaya, bakteriden balinaya bütün canlıları gezin; frekanslarını dinleyin, ölçün ve kime ne faydası olduğunu kaynaklarıyla araştırın.",
};
export const viewport: Viewport = { themeColor: "#0b1a12" };

const FLAGS = `try{var d=document.documentElement,s=JSON.parse(localStorage.getItem("tinios-ayar")||"{}");d.dataset.wall=s.wallpaper||"orman";if(s.calm)d.dataset.calm="1";if(s.boot===false||sessionStorage.getItem("tinios-acik"))d.dataset.booted="1"}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className="antialiased">
        <Script id="tinios-flags" strategy="beforeInteractive">{FLAGS}</Script>
        {children}
      </body>
    </html>
  );
}
