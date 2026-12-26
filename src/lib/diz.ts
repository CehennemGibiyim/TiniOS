/** Pencere dizilimi: açık pencereleri çalışma alanını kaplayan ızgaraya böler. */

export type RectStr = { x: string; y: string; w: string; h: string };

export function pencereDizilim(ids: readonly string[], genislik: number, yukseklik: number): Record<string, RectStr> {
  const out: Record<string, RectStr> = {};
  const n = ids.length;
  if (n === 0 || genislik <= 0 || yukseklik <= 0) return out;
  const kenar = 8;
  const bosluk = 8;
  const cols = n === 1 ? 1 : n === 2 ? (genislik >= yukseklik ? 2 : 1) : Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  const alanW = Math.max(0, genislik - kenar * 2);
  const alanH = Math.max(0, yukseklik - kenar * 2);
  const hucreH = (alanH - bosluk * (rows - 1)) / rows;
  ids.forEach((id, i) => {
    const satir = Math.floor(i / cols);
    const sutun = i % cols;
    // Son satır eksikse kalan pencereler satırı tam genişlikte böler.
    const satirdaki = Math.min(cols, n - satir * cols);
    const hucreW = (alanW - bosluk * (satirdaki - 1)) / satirdaki;
    out[id] = {
      x: `${Math.floor(kenar + sutun * (hucreW + bosluk))}px`,
      y: `${Math.floor(kenar + satir * (hucreH + bosluk))}px`,
      w: `${Math.floor(hucreW)}px`,
      h: `${Math.floor(hucreH)}px`,
    };
  });
  return out;
}
