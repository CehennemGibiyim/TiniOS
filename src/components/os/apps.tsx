import type { AppId } from "./context";

type Rect = { x: string; y: string; w: string; h: string };
type App = { label: string; from: string; to: string; glyph: string; rect: Rect };
const side = (w: number, left: number, top: number, h = "calc(100% - 48px)"): Rect => ({ x: `max(${left}px, calc(50% - ${w / 2}px))`, y: `${top}px`, w: `min(${w}px, calc(100% - ${left + 16}px))`, h });

export const APPS: Record<AppId, App> = {
  agac: { label: "Yaşam Ağacı", from: "#2fa36b", to: "#0f5c3c", glyph: "M12 3.500a2 2 0 100 4 2 2 0 000-4zM5.500 7.500a2 2 0 100 4 2 2 0 000-4zM18.500 7.500a2 2 0 100 4 2 2 0 000-4zM12 7.500V21M5.500 11.500c0 3.500 3 3.500 6.500 4.500M18.500 11.500c0 3.500-3 3.500-6.500 4.500M8.500 21h7", rect: { x: "216px", y: "16px", w: "min(900px, max(700px, calc(100% - 536px)))", h: "calc(100% - 32px)" } },
  canli: { label: "Canlı", from: "#35a6a0", to: "#14615f", glyph: "M5 19C5 10 11 5 20 5c0 9-5 15-13 14M5 20.500c3-5 6-8 10-10", rect: { x: "max(16px, calc(100% - 1116px))", y: "28px", w: "min(1100px, calc(100% - 32px))", h: "calc(100% - 44px)" } },
  belgesel: { label: "Belgesel", from: "#0e8a6d", to: "#07423a", glyph: "M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2zM10 9l5 3-5 3z", rect: side(1040, 140, 20, "calc(100% - 36px)") },
  arsiv: { label: "Arşiv", from: "#bd8d32", to: "#7d5710", glyph: "M3 7c2-3 4-3 6 0s4 3 6 0 4-3 6 0M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0M3 17c2-3 4-3 6 0s4 3 6 0 4-3 6 0", rect: side(920, 200, 28) },
  radyo: { label: "Frekans Radyosu", from: "#ec5a2f", to: "#a92a0d", glyph: "M4 17a8 8 0 0116 0M12 17l4-6M4 20h16M6 13l1.500 1M12 9v2M18 13l-1.500 1", rect: side(780, 200, 24) },
  dil: { label: "Hayvan Dili", from: "#3db1a5", to: "#0d5c63", glyph: "M12 12.600c2.800 0 5.400 2.100 5.400 4.300 0 1.900-1.700 3.200-3.800 3.200-1.100 0-1.700-.400-1.900-.400-.200 0-.800.400-1.900.400-2.100 0-3.800-1.300-3.800-3.200 0-2.200 2.600-4.300 5.400-4.300zM6.400 8.600c.800-.300 1.700.500 2.000 1.800.300 1.200-.200 2.200-1.000 2.500-.900.300-1.800-.600-2.100-1.900-.300-1.200.200-2.100 1.100-2.400zM17.600 8.600c.900.300 1.400 1.200 1.100 2.400-.300 1.300-1.200 2.200-2.100 1.900-.800-.300-1.300-1.300-1.000-2.500.300-1.300 1.200-2.100 2.000-1.800zM9.700 4.500c.900-.200 1.800.800 2.000 2.200.200 1.300-.400 2.400-1.200 2.600-.900.200-1.800-.900-2.000-2.200-.200-1.300.300-2.400 1.200-2.600zM14.300 4.500c.900.200 1.400 1.300 1.200 2.600-.200 1.300-1.100 2.400-2.000 2.200-.800-.200-1.400-1.300-1.200-2.600.200-1.400 1.100-2.400 2.000-2.200z", rect: side(780, 220, 28) },
  avci: { label: "Frekans Avcısı", from: "#e09a2b", to: "#9a5f06", glyph: "M12 12h.010M12 2.500a9.500 9.500 0 100 19 9.500 9.500 0 000-19zM12 7a5 5 0 100 10 5 5 0 000-10zM12 12h.010M4 12H2M22 12h-2M12 4V2M12 22v-2", rect: side(780, 220, 28) },
  istasyon: { label: "Dinleme İstasyonu", from: "#7d60cf", to: "#48309a", glyph: "M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4M9 21h6", rect: side(720, 220, 36) },
  arastirma: { label: "Araştırma", from: "#2c83bd", to: "#124f78", glyph: "M4 4v16h16M8 16v-4M12 16V8M16 16v-6", rect: side(980, 180, 32) },
  dosyalar: { label: "Dosyalarım", from: "#e3a92b", to: "#a86f06", glyph: "M3 7a2 2 0 012-2h4l2 2.500h8a2 2 0 012 2V17a2 2 0 01-2 2H5a2 2 0 01-2-2z", rect: side(760, 240, 56, "min(560px, calc(100% - 72px))") },
  atlas: { label: "Frekans Atlası", from: "#d4587a", to: "#8c2746", glyph: "M4 20V9M8 20v-6M12 20V4M16 20v-9M20 20v-3", rect: side(940, 200, 30) },
  terminal: { label: "Uçbirim", from: "#2b3a32", to: "#070d0a", glyph: "M5 7l5 5-5 5M12.500 17H19", rect: side(660, 260, 84, "min(440px, calc(100% - 100px))") },
  ekle: { label: "Canlı Ekle", from: "#62ab58", to: "#2f6b2f", glyph: "M12 5v14M5 12h14", rect: side(680, 220, 28) },
  ayarlar: { label: "Ayarlar", from: "#7a8a81", to: "#46544c", glyph: "M4 7h10M18 7h2M16 5v4M4 17h4M12 17h8M10 15v4M4 12h2M10 12h10M8 10v4", rect: side(600, 280, 48, "min(640px, calc(100% - 64px))") },
  yontem: { label: "Yöntem", from: "#a5679a", to: "#6d3b66", glyph: "M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7.500v.010", rect: side(640, 260, 48) },
};
export const DESKTOP: AppId[] = ["agac", "belgesel", "arsiv", "atlas", "radyo", "istasyon", "dil", "avci", "arastirma", "dosyalar", "terminal", "ekle", "ayarlar", "yontem"];
export const PINNED: AppId[] = ["agac", "belgesel", "arsiv", "radyo", "istasyon", "arastirma"];

export function AppIcon({ app, size }: { app: AppId; size: number }) {
  const a = APPS[app];
  return (
    <span aria-hidden="true" className="grid shrink-0 place-items-center shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_2px_6px_rgb(0_0_0/0.3)]" style={{ width: size, height: size, borderRadius: size * 0.24, background: `linear-gradient(160deg, ${a.from}, ${a.to})` }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d={a.glyph} />
      </svg>
    </span>
  );
}
