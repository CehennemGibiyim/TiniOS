"use client";
import { setVolume, useAudio } from "@/lib/audio";
import { Icon } from "../bits";
import { yolda } from "@/lib/mode";
import { useOs, type Wallpaper } from "../os/context";

export const WALLS: { id: Wallpaper; label: string }[] = [{ id: "orman", label: "Orman" }, { id: "okyanus", label: "Okyanus" }, { id: "mikro", label: "Mikro dünya" }, { id: "dalga", label: "Dalgalar" }];

export function Settings() {
  const os = useOs();
  const au = useAudio();
  const toggle = (label: string, hint: string, value: boolean, set: (v: boolean) => void) => (
    <label className="flex items-start gap-3">
      <input type="checkbox" className="mt-1 size-4 accent-ink" checked={value} onChange={(e) => set(e.target.checked)} />
      <span><span className="block font-semibold">{label}</span><span className="text-[13px] text-soft">{hint}</span></span>
    </label>
  );
  return (
    <div className="grid content-start gap-7 p-4 @md:p-6">
      <section aria-label="Hesap">
        <h2 className="text-[17px] font-bold">Hesap</h2>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-[17px] font-bold text-white" aria-hidden="true">
            {os.account.name.charAt(0).toLocaleUpperCase("tr")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{os.account.name}</span>
            <span className="block truncate text-[13px] text-soft">
              {os.account.guest ? "Misafir oturumu: verileriniz yalnızca bu tarayıcıda saklanır." : os.account.email}
            </span>
          </span>
          {os.account.guest ? (
            <a className="btn" href={yolda("/giris")}>Giriş yap / Kayıt ol</a>
          ) : (
            <button type="button" className="btn btn-line" onClick={() => void os.logout()}>Çıkış yap</button>
          )}
        </div>
        {!os.account.guest && <p className="mt-2 text-[13px] text-soft">Notlarınız, favorileriniz ve ölçümleriniz hesabınızla birlikte saklanır; başka cihazdan da giriş yapabilirsiniz.</p>}
      </section>
      <section>
        <h2 className="text-[17px] font-bold">Duvar kağıdı</h2>
        <div className="mt-2 grid grid-cols-2 gap-2 @md:grid-cols-4">
          {WALLS.map((w) => (
            <button key={w.id} type="button" aria-pressed={os.settings.wallpaper === w.id} onClick={() => os.setSettings({ wallpaper: w.id })} className={`overflow-hidden rounded-lg text-left ring-offset-2 ${os.settings.wallpaper === w.id ? "ring-2 ring-needle" : "ring-1 ring-line"}`}>
              <span className="block aspect-video bg-desk bg-cover bg-center" style={w.id === "dalga" ? { backgroundImage: "repeating-radial-gradient(circle at 50% 160%, transparent 0 9px, #2e6f55 9px 11px)" } : { backgroundImage: `url(${yolda(`/duvar/${w.id}.jpg`)})` }} />
              <span className="block px-2 py-1 text-[13px] font-semibold">{w.label}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="grid gap-3">
        <h2 className="text-[17px] font-bold">Ses ve görünüm</h2>
        <label className="flex items-center gap-3"><Icon name="vol" /><span className="w-24 font-semibold">Ses düzeyi</span><input type="range" min={0} max={1} step={0.01} value={au.volume} onChange={(e) => setVolume(+e.target.value)} className="min-w-0 flex-1" /></label>
        {toggle("Açılış ekranı", "Her yeni oturumda TınıOS başlangıç ekranı gösterilir.", os.settings.boot, (boot) => os.setSettings({ boot }))}
        {toggle("Hareketi azalt", "Portre titreşimi ve pencere animasyonları durur.", os.settings.calm, (calm) => os.setSettings({ calm }))}
      </section>
      <section className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-line" onClick={os.resetWindows}>Pencereleri sıfırla</button>
        <button type="button" className="btn btn-line" onClick={os.screensaver}><Icon name="screen" size={16} />Ekran koruyucu</button>
        <button type="button" className="btn btn-line" onClick={os.reboot}><Icon name="power" size={16} />Yeniden başlat</button>
      </section>
      <section className="text-[13px] text-soft">
        <h2 className="text-[17px] font-bold text-ink">Veri kaynakları</h2>
        <p className="mt-1">Tür adları ve sınıflandırma: GBIF ve iNaturalist. Fotoğraf, video ve ses kayıtları: iNaturalist gönüllüleri, Wikimedia Commons, Wikipedia ve Pexels; lisansı her öğenin yanında yazar. Makaleler: Europe PMC. Türkçe ad eşleştirme: Wikidata. Duvar kağıtları ile Vibrio ve Supersonus temsili görselleri yapay zekâ ile üretildi. Türkçe seslendirme tarayıcının Web Speech API motorunu kullanır.</p>
      </section>
    </div>
  );
}
