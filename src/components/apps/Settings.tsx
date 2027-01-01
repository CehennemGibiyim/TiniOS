"use client";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { setVolume, useAudio } from "@/lib/audio";
import { Icon } from "../bits";
import { HARITA_IPUCU_YAYIN_GECIKMESI_MS, HAZIR_BANT_TOGGLE_ACIKLAMASI, SES_DUZEYI_METNI, TOGGLE_ACILIS_ACIKLAMASI, TOGGLE_ACILIS_ETIKETI, TOGGLE_HAREKET_ACIKLAMASI, TOGGLE_HAREKET_ETIKETI, TOGGLE_KISA_SESLI_ONAY_ACIKLAMASI, TOGGLE_KISA_SESLI_ONAY_ETIKETI, TOGGLE_SESLI_ONAY_ACIKLAMASI, TOGGLE_SESLI_ONAY_ETIKETI, ACIK_OTURUMLAR_METNI, AYAR_BASLIK_ARSIV, AYAR_BASLIK_DUVAR, AYAR_BASLIK_HATIRLATMA, AYAR_BASLIK_HESAP, AYAR_BASLIK_SES_GORUNUM, AYAR_BASLIK_TEMA, AYAR_BASLIK_VERI_KAYNAKLARI, AYAR_BASLIK_VERI_YEDEGI, CIKIS_YAP_METNI, DOKUM_ACIK_KEY, EKRAN_KORUYUCU_METNI, GIRIS_YAP_KAYIT_METNI, HARITA_IPUCU_SIFIRLA_EVENT, HARITA_SURUKLE_IPUCU_KEY, MEVCUT_SIFRE_METNI, OTURUM_IPTAL_METNI, OTURUMLAR_YUKLENIYOR_METNI, PENCERELERI_SIFIRLA_METNI, SIFRE_BILGI_METNI, SIFRE_DEGISTI_OTURUM_METNI, SIFRE_DEGISTI_YEREL_METNI, SIFRE_DEGISTIR_ETIKETI, SIFRE_DEGISTIR_METNI, SIFRE_DEGISTIRILIYOR_METNI, SIFRE_KAYDEDILIYOR_METNI, SIFRE_UYUSMUYOR_METNI, SURUKLEME_IPUCU_SIFIRLA_METNI, SURUKLEME_IPUCU_SIFIRLA_SAY_METNI, YENIDEN_BASLAT_METNI, YENI_SIFRE_METNI, YENI_SIFRE_TEKRAR_METNI, STATIK, ozelDuvarOku, yolda, yerelSifreDegistir } from "@/lib/mode";
import { ICERIGI_GOSTER_METNI, KAPSAM_ANLADIM_METNI, VAZGEC_METNI, YEDEK_BILGI_ID, YEDEK_DOKUM_UYARI_ID, YEDEK_DOSYASI_SEC_ETIKETI, YEDEK_HATA_ID, YEDEK_KAPSAM_UYARI_ID, YEDEK_OKUNAMADI_METNI, YEDEK_YUKLENDI_METNI, YEDEGI_INDIR_METNI, YEDEKTEN_YUKLE_METNI, YUKLEME_ONIZLEME_BASLIGI, ayarDokumBasligi, ayarSatirMetinleri, dokumUyariParagrafi, kapsamUyariMetni, yuklemeDugmeBasligi, yuklemeDugmeMetni, yuklemeOnizlemeSatiri, yedekMetni, yedekOnizleme, yedekOzetMetni, yedekOzeti, yedekOzetiSatiri, yedekTopla, yedekYukle, type YedekOzeti } from "@/lib/yedek";
import { useOs, type Wallpaper } from "../os/context";
import { HAZIRDA_BANDI_SEC_METNI } from "@/lib/harita";

type OturumSatiri = { id: string; userAgent: string | null; createdAt: string; expiresAt: string; current: boolean };

/** Statik hesapta şifre değiştirme: kayıt bu tarayıcıda tutulur, doğrulama yerel özetle yapılır. */
function YerelSifreDegistir() {
  const os = useOs();
  const [mevcut, setMevcut] = useState("");
  const [yeni, setYeni] = useState("");
  const [tekrar, setTekrar] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const degistir = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setHata(null);
    setBilgi(null);
    if (yeni !== tekrar) {
      setHata(SIFRE_UYUSMUYOR_METNI);
      setBusy(false);
      return;
    }
    const r = await yerelSifreDegistir(os.account.email, mevcut, yeni);
    setBusy(false);
    if (!r.ok) return setHata(r.error);
    setMevcut("");
    setYeni("");
    setTekrar("");
    setBilgi(SIFRE_DEGISTI_YEREL_METNI);
  };

  return (
    <form onSubmit={degistir} className="mt-4 grid max-w-sm gap-2" aria-label={SIFRE_DEGISTIR_ETIKETI}>
      <p className="text-[13px] text-soft">{SIFRE_BILGI_METNI}</p>
      <label className="block">
        <span className="mb-1 block text-[13px] font-semibold">{MEVCUT_SIFRE_METNI}</span>
        <input type="password" required autoComplete="current-password" minLength={8} maxLength={128} className="field" value={mevcut} onChange={(e) => setMevcut(e.target.value)} />
      </label>
      <label className="block">
        <span className="mb-1 block text-[13px] font-semibold">{YENI_SIFRE_METNI}</span>
        <input type="password" required autoComplete="new-password" minLength={8} maxLength={128} className="field" value={yeni} onChange={(e) => setYeni(e.target.value)} />
      </label>
      <label className="block">
        <span className="mb-1 block text-[13px] font-semibold">{YENI_SIFRE_TEKRAR_METNI}</span>
        <input type="password" required autoComplete="new-password" minLength={8} maxLength={128} className="field" value={tekrar} onChange={(e) => setTekrar(e.target.value)} />
      </label>
      {hata && <p role="alert" className="rounded-lg bg-[#fbdcd3] px-3 py-2 text-[13px] text-[#8b2209]">{hata}</p>}
      {bilgi && <p role="status" className="rounded-lg bg-[#d5ecdf] px-3 py-2 text-[13px] text-[#0a4f35]">{bilgi}</p>}
      <button type="submit" className="btn justify-self-start" disabled={busy}>{busy ? SIFRE_DEGISTIRILIYOR_METNI : SIFRE_DEGISTIR_METNI}</button>
    </form>
  );
}

export const WALLS: { id: Wallpaper; label: string }[] = [{ id: "orman", label: "Orman" }, { id: "okyanus", label: "Okyanus" }, { id: "mikro", label: "Mikro dünya" }, { id: "dalga", label: "Dalgalar" }];

const DUVAR_ETIKET: Record<string, string> = WALLS.reduce<Record<string, string>>((acc, w) => {
  acc[w.id] = w.label;
  return acc;
}, { ozel: "Özel" });

/** Dökümün açık/kapalı seçimi oturumda hatırlanır; kalıcı tercih açıksa cihaza da yazılır. */
let dokumAcikHafiza: boolean | null = null;

/** Ayar alanlarının açılabilir dökümü (bilinen alanların değeriyle). */
function AyarDokumu({ ozet }: { ozet: YedekOzeti }) {
  const os = useOs();
  const hatirla = os.settings.dokumHatirla;
  const [acik, setAcik] = useState(() => {
    if (hatirla) {
      try {
        const v = localStorage.getItem(DOKUM_ACIK_KEY);
        if (v === "1") return true;
        if (v === "0") return false;
      } catch {}
    }
    return dokumAcikHafiza ?? ozet.ayarAlanlari.length <= 4;
  });
  if (!ozet.ayarAlanlari.length) return null;
  return (
    <details className="mt-1 max-w-md text-[13px]" open={acik} onToggle={(e) => { const v = e.currentTarget.open; setAcik(v); dokumAcikHafiza = v; try { if (hatirla) localStorage.setItem(DOKUM_ACIK_KEY, v ? "1" : "0"); else localStorage.removeItem(DOKUM_ACIK_KEY); } catch {} }}>
      <summary className="cursor-pointer font-semibold">{ayarDokumBasligi(ozet.ayarAlanlari.length)}</summary>
      <p className="mt-1 break-words">{ayarSatirMetinleri(ozet.ayarAlanlari, ozet.ayarDegerleri, DUVAR_ETIKET).join(" · ")}</p>
    </details>
  );
}

/** Statik verinin JSON yedeğini indirme ve geri yükleme. */
function YedekAraclari() {
  const os = useOs();
  const [hata, setHata] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [ozet, setOzet] = useState<YedekOzeti | null>(null);
  const [onizleme, setOnizleme] = useState<{ data: unknown; ozet: YedekOzeti; ad: string; gecerliKapsam: string } | null>(null);
  const [kapsamAnladim, setKapsamAnladim] = useState(false);

  const ozetiGoster = () => {
    setHata(null);
    setOnizleme(null);
    setOzet(yedekOzeti(yedekTopla()));
  };

  const indir = () => {
    const yedek = yedekTopla();
    setOnizleme(null);
    setOzet(yedekOzeti(yedek));
    const blob = new Blob([yedekMetni(yedek)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tinios-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const dosyaSec = async (e: ChangeEvent<HTMLInputElement>) => {
    const dosya = e.target.files?.[0];
    e.target.value = "";
    if (!dosya) return;
    setHata(null);
    setBilgi(null);
    setOzet(null);
    setOnizleme(null);
    setKapsamAnladim(false);
    let data: unknown;
    try {
      data = JSON.parse(await dosya.text()) as unknown;
    } catch {
      setHata(YEDEK_OKUNAMADI_METNI);
      return;
    }
    const r = yedekOnizleme(data);
    if (!r.ok) return setHata(r.error);
    setOnizleme({ data, ozet: r.ozet, ad: dosya.name, gecerliKapsam: yedekTopla().kapsam });
  };

  const yukle = () => {
    if (!onizleme) return;
    const r = yedekYukle(onizleme.data);
    if (!r.ok) return setHata(r.error);
    setOnizleme(null);
    setBilgi(YEDEK_YUKLENDI_METNI);
    setTimeout(() => window.location.reload(), 900);
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-line" aria-describedby={hata ? YEDEK_HATA_ID : bilgi ? YEDEK_BILGI_ID : undefined} onClick={ozetiGoster}>{ICERIGI_GOSTER_METNI}</button>
        <button type="button" className="btn" aria-describedby={hata ? YEDEK_HATA_ID : bilgi ? YEDEK_BILGI_ID : undefined} onClick={indir}>{YEDEGI_INDIR_METNI}</button>
        <label className="btn btn-line cursor-pointer">
          {YEDEKTEN_YUKLE_METNI}
          <input type="file" accept="application/json,.json" className="sr-only" aria-describedby={hata ? YEDEK_HATA_ID : undefined} onChange={(e) => void dosyaSec(e)} aria-label={YEDEK_DOSYASI_SEC_ETIKETI} />
        </label>
      </div>
      {ozet && (<><p role="status" className="mt-2 max-w-md rounded-lg bg-wash px-3 py-2 text-[13px]">{yedekOzetiSatiri(ozet)}</p><AyarDokumu ozet={ozet} /></>)}
      {onizleme && (
        <div className="mt-2 max-w-md rounded-lg bg-wash px-3 py-2 text-[13px]">
          <p role="status"><strong>{YUKLEME_ONIZLEME_BASLIGI}</strong> {yuklemeOnizlemeSatiri(onizleme.ad, onizleme.ozet)}</p>
          <AyarDokumu ozet={onizleme.ozet} />
          {onizleme.ozet.dokumAcik !== null && !os.settings.dokumHatirla && (
            <p id={YEDEK_DOKUM_UYARI_ID} className="mt-1 rounded bg-[#f7e7bd] px-2 py-1 text-[#7a5200]">{dokumUyariParagrafi()}</p>
          )}
          {onizleme.ozet.kapsam && onizleme.ozet.kapsam !== onizleme.gecerliKapsam && (
            <p id={YEDEK_KAPSAM_UYARI_ID} className="mt-1 rounded bg-[#f7e7bd] px-2 py-1 text-[#7a5200]">{kapsamUyariMetni(onizleme.ozet.kapsam, onizleme.gecerliKapsam)}</p>
          )}
          {onizleme.ozet.kapsam && onizleme.ozet.kapsam !== onizleme.gecerliKapsam && (
            <label className="mt-1 flex items-center gap-2"><input type="checkbox" checked={kapsamAnladim} onChange={(e) => setKapsamAnladim(e.target.checked)} className="size-4 accent-ink" /> {KAPSAM_ANLADIM_METNI}</label>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {onizleme.ozet.bolumSayisi > 0 && <button type="button" className="btn" disabled={!!onizleme.ozet.kapsam && onizleme.ozet.kapsam !== onizleme.gecerliKapsam && !kapsamAnladim} title={yuklemeDugmeBasligi(!!onizleme.ozet.kapsam && onizleme.ozet.kapsam !== onizleme.gecerliKapsam, kapsamAnladim, onizleme.ozet.dokumAcik !== null && !os.settings.dokumHatirla)} aria-describedby={[onizleme.ozet.kapsam && onizleme.ozet.kapsam !== onizleme.gecerliKapsam ? YEDEK_KAPSAM_UYARI_ID : null, onizleme.ozet.dokumAcik !== null && !os.settings.dokumHatirla ? YEDEK_DOKUM_UYARI_ID : null, hata ? YEDEK_HATA_ID : null].filter(Boolean).join(" ") || undefined} onClick={yukle}>{yuklemeDugmeMetni(!!onizleme.ozet.kapsam && onizleme.ozet.kapsam !== onizleme.gecerliKapsam)}</button>}
            <button type="button" className="btn btn-line" onClick={() => { setOnizleme(null); setKapsamAnladim(false); setHata(null); }}>{VAZGEC_METNI}</button>
          </div>
        </div>
      )}
      {hata && <p id={YEDEK_HATA_ID} role="alert" className="mt-2 max-w-md rounded-lg bg-[#fbdcd3] px-3 py-2 text-[13px] text-[#8b2209]">{hata}</p>}
      {bilgi && <p id={YEDEK_BILGI_ID} role="status" className="mt-2 max-w-md rounded-lg bg-[#d5ecdf] px-3 py-2 text-[13px] text-[#0a4f35]">{bilgi}</p>}
    </div>
  );
}

/** Sunuculu hesapta şifre değiştirme ve açık oturumları yönetme. */
function HesapGuvenligi() {
  const os = useOs();
  const [oturumlar, setOturumlar] = useState<OturumSatiri[] | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const yukle = () =>
    os.api<{ sessions: OturumSatiri[] }>("/api/auth/oturumlar")
      .then((d) => setOturumlar(d.sessions))
      .catch((e: Error) => setHata(e.message));
  useEffect(() => {
    yukle();
    // yalnızca ilk açılışta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const degistir = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setHata(null);
    setBilgi(null);
    const fd = new FormData(e.currentTarget as HTMLFormElement);
    try {
      await os.api("/api/auth/sifre-degistir", { method: "POST", body: JSON.stringify({ currentPassword: fd.get("mevcut"), newPassword: fd.get("yeni") }) });
      (e.target as HTMLFormElement).reset();
      setBilgi(SIFRE_DEGISTI_OTURUM_METNI);
      void yukle();
    } catch (err) {
      setHata((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const iptal = async (id: string) => {
    setHata(null);
    try {
      await os.api("/api/auth/oturumlar", { method: "POST", body: JSON.stringify({ id }) });
      void yukle();
    } catch (err) {
      setHata((err as Error).message);
    }
  };

  return (
    <div className="mt-5 grid gap-5 border-t border-line pt-4">
      <form onSubmit={degistir} className="grid gap-3">
        <h3 className="text-[15px] font-bold">{SIFRE_DEGISTIR_METNI}</h3>
        <div className="grid gap-3 @md:grid-cols-2">
          <label className="grid gap-1 text-[13px] font-semibold">{MEVCUT_SIFRE_METNI}
            <input name="mevcut" type="password" required autoComplete="current-password" maxLength={128} className="field" />
          </label>
          <label className="grid gap-1 text-[13px] font-semibold">{YENI_SIFRE_METNI}
            <input name="yeni" type="password" required minLength={8} maxLength={128} autoComplete="new-password" className="field" />
          </label>
        </div>
        {hata && <p role="alert" className="rounded-lg bg-[#fbdcd3] px-3 py-2 text-[13px] text-[#8b2209]">{hata}</p>}
        {bilgi && <p role="status" className="rounded-lg bg-[#d5ecdf] px-3 py-2 text-[13px] text-[#0a4f35]">{bilgi}</p>}
        <div><button type="submit" disabled={busy} className="btn">{busy ? SIFRE_KAYDEDILIYOR_METNI : SIFRE_DEGISTIR_METNI}</button></div>
      </form>
      <div>
        <h3 className="text-[15px] font-bold">{ACIK_OTURUMLAR_METNI}</h3>
        {oturumlar === null && !hata ? (
          <p className="mt-1 text-[13px] text-soft">{OTURUMLAR_YUKLENIYOR_METNI}</p>
        ) : (
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {(oturumlar ?? []).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-2 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{o.userAgent || "Bilinmeyen cihaz"}{o.current ? " · Bu oturum" : ""}</span>
                  <span className="block text-[12px] text-soft">{new Date(o.createdAt).toLocaleString("tr-TR")} · bitiş {new Date(o.expiresAt).toLocaleDateString("tr-TR")}</span>
                </span>
                {!o.current && <button type="button" className="btn btn-line" onClick={() => void iptal(o.id)}>{OTURUM_IPTAL_METNI}</button>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}


export function Settings() {
  const hatirlatmaDegistir = async () => {
    if (os.settings.hatirlatma) {
      os.setSettings({ hatirlatma: false });
      return;
    }
    if (!("Notification" in window)) {
      os.say("Bu tarayıcı bildirim desteklemiyor.");
      return;
    }
    const izin = await Notification.requestPermission();
    if (izin === "granted") {
      os.setSettings({ hatirlatma: true });
      os.say("Hatırlatma açıldı: her gün günün canlısı için bir bildirim göreceksiniz.");
    } else os.say("Bildirim izni verilmedi; hatırlatma açılmadı.");
  };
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
        <h2 className="text-[17px] font-bold">{AYAR_BASLIK_HESAP}</h2>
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
            <>
              <a className="btn" href={yolda("/giris")}>{GIRIS_YAP_KAYIT_METNI}</a>
              <button type="button" className="btn btn-line" onClick={() => void os.logout()}>{CIKIS_YAP_METNI}</button>
            </>
          ) : (
            <button type="button" className="btn btn-line" onClick={() => void os.logout()}>{CIKIS_YAP_METNI}</button>
          )}
        </div>
        {!os.account.guest && <p className="mt-2 text-[13px] text-soft">Notlarınız, favorileriniz ve ölçümleriniz hesabınızla birlikte saklanır; başka cihazdan da giriş yapabilirsiniz.</p>}
        {!os.account.guest && !STATIK && <HesapGuvenligi />}
        {STATIK && !os.account.guest && <YerelSifreDegistir />}
      </section>
      {STATIK && (
        <section aria-label="Veri yedeği">
          <h2 className="text-[17px] font-bold">{AYAR_BASLIK_VERI_YEDEGI}</h2>
          <p className="mt-1 max-w-[68ch] text-[14px] text-soft">
            Notlarınız, favorileriniz, ölçümleriniz, Atlas kayıtlarınız ve ayarlarınız (tema, duvar kâğıdı, hazır bant tercihi gibi) yalnızca bu tarayıcıda saklanır. Yedeği indirip saklayın; başka tarayıcıya ya da cihaza yükleyerek taşıyabilirsiniz. Şifreniz ve hesap bilgileriniz yedeğe girmez.
          </p>
          <YedekAraclari />
          <div className="mt-3 max-w-md">{toggle("Döküm seçimini cihazda hatırla", "Açıkken ayar dökümünün açık/kapalı seçimi bu cihazda saklanır; kapalıyken seçim yalnızca oturumda hatırlanır.", os.settings.dokumHatirla, (dokumHatirla) => { os.setSettings({ dokumHatirla }); try { if (dokumHatirla) { if (dokumAcikHafiza !== null) localStorage.setItem(DOKUM_ACIK_KEY, dokumAcikHafiza ? "1" : "0"); } else localStorage.removeItem(DOKUM_ACIK_KEY); } catch {} })}</div>
        </section>
      )}
      <section>
        <h2 className="text-[17px] font-bold">{AYAR_BASLIK_TEMA}</h2>
        <p className="mt-1 text-[13px] text-soft">Pencere ve panellerin aydınlığı. Masaüstü kabuğu her temada koyu kalır; Belgesel ve Radyo kendi koyu tasarımlarını korur.</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {([["acik", "Açık", "#fafcf9", "#10231a"], ["koyu", "Koyu", "#141f19", "#e7f0e9"]] as const).map(([id, label, zbg, zm]) => (
            <button key={id} type="button" aria-pressed={os.settings.tema === id} onClick={() => os.setSettings({ tema: id })} className={`overflow-hidden rounded-lg text-left ring-offset-2 ${os.settings.tema === id ? "ring-2 ring-needle" : "ring-1 ring-line"}`}>
              <span className="block aspect-video p-2.5" style={{ background: zbg }}>
                <span className="block h-2 w-3/4 rounded" style={{ background: zm }} />
                <span className="mt-1.5 block h-2 w-1/2 rounded opacity-60" style={{ background: zm }} />
                <span className="mt-1.5 block h-2 w-2/3 rounded opacity-40" style={{ background: zm }} />
              </span>
              <span className="block px-2 py-1 text-[13px] font-semibold">{label}</span>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-[17px] font-bold">{AYAR_BASLIK_HATIRLATMA}</h2>
        <p className="mt-1 max-w-[62ch] text-[13px] text-soft">Açarsanız, her gün bir kez günün canlısı için bildirim alırsınız. Bildirim yalnızca TınıOS açıkken gelir; dokununca canlı dosyası açılır ve sesi çalar.</p>
        <button type="button" aria-pressed={os.settings.hatirlatma} onClick={() => void hatirlatmaDegistir()} className={`mt-2 rounded-full px-4 py-1.5 text-[13px] font-semibold ${os.settings.hatirlatma ? "bg-ink text-white" : "bg-wash hover:bg-line"}`}>
          {os.settings.hatirlatma ? "Hatırlatma açık — kapatmak için dokunun" : "Her gün hatırlat"}
        </button>
        {(typeof window === "undefined" || !("Notification" in window)) && <p className="mt-1 text-[12px] text-soft">Bu tarayıcı sistem bildirimlerini desteklemiyor.</p>}
        {typeof Notification !== "undefined" && Notification.permission === "denied" && <p className="mt-1 text-[12px] text-soft">Bildirim izni tarayıcıda reddedilmiş; hatırlatma için adres çubuğundaki kilit simgesinden izin vermeniz gerekir.</p>}
      </section>
      <section>
        <h2 className="text-[17px] font-bold">{AYAR_BASLIK_DUVAR}</h2>
        <div className="mt-2 grid grid-cols-2 gap-2 @md:grid-cols-4">
          {ozelDuvarOku() && (
            <button key="ozel" type="button" aria-pressed={os.settings.wallpaper === "ozel"} onClick={() => os.setSettings({ wallpaper: "ozel" })} className={`overflow-hidden rounded-lg text-left ring-offset-2 ${os.settings.wallpaper === "ozel" ? "ring-2 ring-needle" : "ring-1 ring-line"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ozelDuvarOku()!} alt="" className="block aspect-video w-full object-cover" />
              <span className="block px-2 py-1 text-[13px] font-semibold">Kendi spektrumum</span>
            </button>
          )}
          {WALLS.map((w) => (
            <button key={w.id} type="button" aria-pressed={os.settings.wallpaper === w.id} onClick={() => os.setSettings({ wallpaper: w.id })} className={`overflow-hidden rounded-lg text-left ring-offset-2 ${os.settings.wallpaper === w.id ? "ring-2 ring-needle" : "ring-1 ring-line"}`}>
              <span className="block aspect-video bg-desk bg-cover bg-center" style={w.id === "dalga" ? { backgroundImage: "repeating-radial-gradient(circle at 50% 160%, transparent 0 9px, #2e6f55 9px 11px)" } : { backgroundImage: `url(${yolda(`/duvar/${w.id}.jpg`)})` }} />
              <span className="block px-2 py-1 text-[13px] font-semibold">{w.label}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="grid gap-3">
        <h2 className="text-[17px] font-bold">{AYAR_BASLIK_ARSIV}</h2>
        {toggle(HAZIRDA_BANDI_SEC_METNI, HAZIR_BANT_TOGGLE_ACIKLAMASI, os.settings.hazirBant, (hazirBant) => os.setSettings({ hazirBant }))}
        <button type="button" className="btn btn-line justify-self-start" onClick={() => { try { localStorage.removeItem(HARITA_SURUKLE_IPUCU_KEY); } catch {} os.open("arsiv"); const yayinla = () => window.dispatchEvent(new Event(HARITA_IPUCU_SIFIRLA_EVENT)); yayinla(); setTimeout(yayinla, HARITA_IPUCU_YAYIN_GECIKMESI_MS); os.say(SURUKLEME_IPUCU_SIFIRLA_SAY_METNI); }}>{SURUKLEME_IPUCU_SIFIRLA_METNI}</button>
      </section>
      <section className="grid gap-3">
        <h2 className="text-[17px] font-bold">{AYAR_BASLIK_SES_GORUNUM}</h2>
        <label className="flex items-center gap-3"><Icon name="vol" /><span className="w-24 font-semibold">{SES_DUZEYI_METNI}</span><input type="range" min={0} max={1} step={0.01} value={au.volume} onChange={(e) => setVolume(+e.target.value)} className="min-w-0 flex-1" /></label>
        {toggle(TOGGLE_ACILIS_ETIKETI, TOGGLE_ACILIS_ACIKLAMASI, os.settings.boot, (boot) => os.setSettings({ boot }))}
        {toggle(TOGGLE_HAREKET_ETIKETI, TOGGLE_HAREKET_ACIKLAMASI, os.settings.calm, (calm) => os.setSettings({ calm }))}
        {toggle(TOGGLE_SESLI_ONAY_ETIKETI, TOGGLE_SESLI_ONAY_ACIKLAMASI, os.settings.rozetSesOnay, (rozetSesOnay) => os.setSettings({ rozetSesOnay }))}
        {os.settings.rozetSesOnay && toggle(TOGGLE_KISA_SESLI_ONAY_ETIKETI, TOGGLE_KISA_SESLI_ONAY_ACIKLAMASI, os.settings.rozetSesKisa, (rozetSesKisa) => os.setSettings({ rozetSesKisa }))}
      </section>
      <section className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-line" onClick={os.resetWindows}>{PENCERELERI_SIFIRLA_METNI}</button>
        <button type="button" className="btn btn-line" onClick={os.screensaver}><Icon name="screen" size={16} />{EKRAN_KORUYUCU_METNI}</button>
        <button type="button" className="btn btn-line" onClick={os.reboot}><Icon name="power" size={16} />{YENIDEN_BASLAT_METNI}</button>
      </section>
      <section className="text-[13px] text-soft">
        <h2 className="text-[17px] font-bold text-ink">{AYAR_BASLIK_VERI_KAYNAKLARI}</h2>
        <p className="mt-1">Tür adları ve sınıflandırma: GBIF ve iNaturalist. Fotoğraf, video ve ses kayıtları: iNaturalist gönüllüleri, Wikimedia Commons, Wikipedia ve Pexels; lisansı her öğenin yanında yazar. Makaleler: Europe PMC. Türkçe ad eşleştirme: Wikidata. Duvar kağıtları ile Vibrio ve Supersonus temsili görselleri yapay zekâ ile üretildi. Türkçe seslendirme tarayıcının Web Speech API motorunu kullanır.</p>
      </section>
    </div>
  );
}
