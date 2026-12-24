/**
 * Derleme modu: sunuculu (varsayılan) ya da statik (GitHub Pages gibi sunucusuz barındırma).
 * Statik mod `NEXT_PUBLIC_TINIOS_STATIK=1` ile derlenir; Pages iş akışı bunu otomatik yapar.
 * Bu dosya tarayıcıda da kullanılır; yalnızca `NEXT_PUBLIC_` değişkenlerine bakar.
 */
export const STATIK = process.env.NEXT_PUBLIC_TINIOS_STATIK === "1";

/** Alt yol önekli barındırmada (örn. `/TiniOS`) sayfa ve varlıkların önüne eklenir. Boşsa kök dizin. */
export const BASE = (process.env.NEXT_PUBLIC_TINIOS_BASE ?? "").replace(/\/$/, "");

/** `/giris`, `/duvar/orman.jpg` gibi kök-başlangıçlı yolları öneksizken aynen, alt yolda önekli döndürür. */
export const yolda = (p: string): string => (BASE && p.startsWith("/") ? `${BASE}${p}` : p);

/** Statik sürümde sunucu gerektiren özelliklerin kullanıcıya gösterilen ortak açıklaması. */
export const STATIK_NOTU =
  "Bu istek yalnızca sunuculu sürümde çalışır (ör. gerçek hesap oturumları). Statik sürümde arşiv, Yaşam Ağacı, Frekans Atlası ölçümü, belgesel arama ve altyazı çevirisi tarayıcıdan doğrudan kaynaklara bağlanarak çalışır; yerel kayıtlarınız bu cihazda tutulur.";

/** Yerel (statik) hesabın tarayıcıdaki anahtarları */
export const YEREL_HESAP_KEY = "tinios-hesap";
export const YEREL_MISAFIR_KEY = "tinios-misafir-yerel";

export type YerelHesap = { name: string; email: string; guest: boolean };

export function yerelHesap(): YerelHesap | null {
  try {
    const raw = localStorage.getItem(YEREL_HESAP_KEY);
    if (raw) {
      const v = JSON.parse(raw) as Partial<YerelHesap>;
      if (typeof v.name === "string" && v.name) return { name: v.name, email: typeof v.email === "string" ? v.email : "", guest: !!v.guest };
    }
    if (localStorage.getItem(YEREL_MISAFIR_KEY) === "1") return { name: "Misafir", email: "", guest: true };
  } catch {}
  return null;
}

export function yerelHesapYaz(h: YerelHesap): void {
  try {
    localStorage.setItem(YEREL_HESAP_KEY, JSON.stringify(h));
    localStorage.removeItem(YEREL_MISAFIR_KEY);
  } catch {}
}

/** Açık yönlendirme (open redirect) engeli: yalnızca site içi yollar kabul edilir. */
export function safeNext(v: unknown): string {
  if (typeof v !== "string") return "/";
  const s = v.trim();
  return s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") ? s : "/";
}

export function yerelHesapSil(): void {
  try {
    localStorage.removeItem(YEREL_HESAP_KEY);
    localStorage.removeItem(YEREL_MISAFIR_KEY);
  } catch {}
}
