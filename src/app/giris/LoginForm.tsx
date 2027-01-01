"use client";
import { useState, type FormEvent } from "react";
import { ADINIZ_IPUCU_METNI, ADINIZ_METNI, EPOSTA_ETIKETI, EPOSTA_IPUCU_METNI, MISAFIR_ADI, MISAFIR_GEZ_METNI, SIFREMI_UNUTTUM_METNI, YA_DA_METNI, GIRIS_BASLIK_METNI, GIRIS_BEKLE_METNI, GIRIS_GRUP_ETIKETI, GIRIS_ISTEK_ALINAMADI_METNI, GIRIS_YAPILAMADI_METNI, GIRIS_YAP_METNI, GIRISE_DON_METNI, GIZLE_METNI, GOSTER_METNI, HESABIMI_OLUSTUR_METNI, KAYIT_OL_METNI, KAYIT_IPUCU_METNI, MISAFIR_GIRIS_ACILAMADI_METNI, SIFRE_UYUSMUYOR_METNI, SIFRE_METNI, SIFREMI_SIFIRLA_METNI, SIFRENIZ_IPUCU_METNI, SIFRE_IPUCU_METNI, SIFRE_SIFIRLANAMADI_METNI, SIFRE_SIFIRLANDI_METNI, SIFRE_SIFIRLAMA_BASLIK_METNI, SIFRE_TEKRAR_IPUCU_METNI, SIFIRLAMA_EPOSTA_METNI, SIFIRLAMA_GONDER_METNI, SUNUCU_ULASILAMADI_METNI, STATIK, YENI_SIFRE_BASLIK_METNI, YENI_SIFRE_METNI, YENI_SIFRE_TEKRAR_METNI, yolda, yerelGiris, yerelHesapYaz, yerelKayitOl, yerelMisafirVerisiniTasi } from "@/lib/mode";

type Mode = "giris" | "kayit" | "unuttum" | "sifirla";

function guestWorkspace(): string | null {
  try {
    return localStorage.getItem("tinios-alan");
  } catch {
    return null;
  }
}

async function postJson(url: string, data: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  const r = await fetch(yolda(url), {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
  const d = (await r.json().catch(() => ({}))) as { error?: string };
  return { ok: r.ok, error: d.error };
}

/** Giriş / kayıt / şifre sıfırlama formu. Statik sürümde hesap yalnızca bu tarayıcıda tutulur. */
export function LoginForm({ next, resetToken }: { next: string; resetToken?: string | null }) {
  const [mode, setMode] = useState<Mode>(!STATIK && resetToken ? "sifirla" : "giris");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const modaGit = (m: Mode) => {
    setMode(m);
    setError(null);
    setNotice(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "sifirla") {
        if (password !== confirm) {
          setError(SIFRE_UYUSMUYOR_METNI);
          return;
        }
        const r = await postJson("/api/auth/sifre-sifirla", { token: resetToken, password });
        if (!r.ok) return setError(r.error ?? SIFRE_SIFIRLANAMADI_METNI);
        setPassword("");
        setConfirm("");
        modaGit("giris");
        setNotice(SIFRE_SIFIRLANDI_METNI);
        return;
      }
      if (mode === "unuttum") {
        const r = await postJson("/api/auth/sifremi-unuttum", { email });
        if (!r.ok) return setError(r.error ?? GIRIS_ISTEK_ALINAMADI_METNI);
        setNotice(SIFIRLAMA_EPOSTA_METNI);
        return;
      }
      // GitHub Pages gibi sunucusuz sürümde hesap yalnızca bu tarayıcıda tutulur:
      // kayıt defterinde ad + şifre özeti saklanır, giriş şifreyi doğrular.
      // Çıkış yalnızca oturumu kapatır; adınız ve verileriniz bu tarayıcıda kalır.
      if (STATIK) {
        const eposta = email.trim();
        const r = mode === "kayit" ? await yerelKayitOl(name, eposta, password) : await yerelGiris(eposta, password);
        if (!r.ok) return setError(r.error);
        yerelMisafirVerisiniTasi(eposta);
        yerelHesapYaz({ name: r.name, email: eposta, guest: false });
        try {
          localStorage.removeItem("tinios-alan");
        } catch {}
        window.location.href = yolda(next);
        return;
      }
      const r = await postJson(mode === "kayit" ? "/api/auth/kayit" : "/api/auth/giris", { name, email, password, guestWorkspace: guestWorkspace() });
      if (!r.ok) {
        setError(r.error ?? GIRIS_YAPILAMADI_METNI);
        return;
      }
      // Misafir kimliği artık hesapla eşleşti; yeni misafir gerekirse yeniden üretilir.
      try {
        localStorage.removeItem("tinios-alan");
      } catch {}
      window.location.href = yolda(next);
    } catch {
      setError(SUNUCU_ULASILAMADI_METNI);
    } finally {
      setBusy(false);
    }
  };

  const guest = async () => {
    setBusy(true);
    setError(null);
    try {
      if (STATIK) {
        yerelHesapYaz({ name: MISAFIR_ADI, email: "", guest: true });
      } else {
        const r = await fetch(yolda("/api/auth/misafir"), { method: "POST", credentials: "same-origin" });
        if (!r.ok) throw new Error("guest");
      }
      window.location.href = yolda(next);
    } catch {
      setError(MISAFIR_GIRIS_ACILAMADI_METNI);
      setBusy(false);
    }
  };

  const tab = (m: Mode, label: string) => (
    <button
      key={m}
      type="button"
      aria-pressed={mode === m}
      onClick={() => modaGit(m)}
      className={`flex-1 rounded-lg px-3 py-2 text-[14px] font-semibold ${mode === m ? "bg-ink text-white shadow" : "text-soft hover:bg-wash"}`}
    >
      {label}
    </button>
  );

  const passwordField = (id: string, label: string, value: string, set: (v: string) => void, auto: string, placeholder: string) => (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-semibold">{label}</label>
      <div className="relative">
        <input id={id} name={id} type={show ? "text" : "password"} autoComplete={auto} required minLength={mode === "unuttum" ? undefined : 8} maxLength={128} className="field pr-20" value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder} />
        <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} className="absolute inset-y-0 right-2 px-1 text-[12px] font-semibold text-soft hover:text-ink">
          {show ? GIZLE_METNI : GOSTER_METNI}
        </button>
      </div>
    </div>
  );

  return (
    <div className="w-full max-w-[420px] rounded-3xl bg-pane p-6 text-ink shadow-[0_24px_80px_rgb(0_0_0/0.45)] @sm:p-8">
      <div className="grid justify-items-center gap-2 text-center">
        <svg width="150" height="48" viewBox="0 0 220 70" aria-hidden="true">
          <path d="M5 35 Q30 8 55 35 T105 35 T155 35 T205 35" fill="none" stroke="#d93a16" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <p className="text-[34px] font-bold leading-none" style={{ fontStretch: "125%" }}>TınıOS</p>
        <p className="text-[13px] text-soft">
          {mode === "unuttum" ? SIFRE_SIFIRLAMA_BASLIK_METNI : mode === "sifirla" ? YENI_SIFRE_BASLIK_METNI : GIRIS_BASLIK_METNI}
        </p>
      </div>

      {(mode === "giris" || mode === "kayit") && (
        <div className="mt-6 flex gap-1 rounded-xl bg-wash p-1" role="group" aria-label={GIRIS_GRUP_ETIKETI}>
          {tab("giris", GIRIS_YAP_METNI)}
          {tab("kayit", KAYIT_OL_METNI)}
        </div>
      )}

      <form onSubmit={submit} className="mt-5 grid gap-4" noValidate={false}>
        {mode === "kayit" && (
          <div>
            <label htmlFor="ad" className="mb-1 block text-[13px] font-semibold">{ADINIZ_METNI}</label>
            <input id="ad" name="name" autoComplete="name" required minLength={2} maxLength={80} className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={ADINIZ_IPUCU_METNI} />
          </div>
        )}
        {(mode === "giris" || mode === "kayit" || mode === "unuttum") && (
          <div>
            <label htmlFor="eposta" className="mb-1 block text-[13px] font-semibold">{EPOSTA_ETIKETI}</label>
            <input id="eposta" name="email" type="email" autoComplete="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={EPOSTA_IPUCU_METNI} />
          </div>
        )}
        {(mode === "giris" || mode === "kayit" || mode === "sifirla") &&
          passwordField("sifre", mode === "sifirla" ? YENI_SIFRE_METNI : SIFRE_METNI, password, setPassword, mode === "giris" ? "current-password" : "new-password", mode === "giris" ? SIFRENIZ_IPUCU_METNI : SIFRE_IPUCU_METNI)}
        {mode === "sifirla" && passwordField("sifre-tekrar", YENI_SIFRE_TEKRAR_METNI, confirm, setConfirm, "new-password", SIFRE_TEKRAR_IPUCU_METNI)}
        {mode === "kayit" && <p className="-mt-2 text-[12px] text-soft">{KAYIT_IPUCU_METNI}</p>}

        {mode === "giris" && !STATIK && (
          <div className="text-right">
            <button type="button" className="link text-[13px] font-semibold" onClick={() => modaGit("unuttum")}>{SIFREMI_UNUTTUM_METNI}</button>
          </div>
        )}

        {error && <p role="alert" className="rounded-lg bg-[#fbdcd3] px-3 py-2 text-[13px] text-[#8b2209]">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-[#d5ecdf] px-3 py-2 text-[13px] text-[#0a4f35]">{notice}</p>}

        <button type="submit" disabled={busy} className="btn w-full py-3 text-[15px]">
          {busy ? GIRIS_BEKLE_METNI : mode === "kayit" ? HESABIMI_OLUSTUR_METNI : mode === "unuttum" ? SIFIRLAMA_GONDER_METNI : mode === "sifirla" ? SIFREMI_SIFIRLA_METNI : GIRIS_YAP_METNI}
        </button>
        {(mode === "unuttum" || mode === "sifirla") && (
          <button type="button" className="link justify-self-center text-[13px] font-semibold" onClick={() => modaGit("giris")}>{GIRISE_DON_METNI}</button>
        )}
      </form>

      {(mode === "giris" || mode === "kayit") && (
        <>
          <div className="my-4 flex items-center gap-3 text-[12px] font-semibold text-soft" aria-hidden="true">
            <span className="h-px flex-1 bg-line" /> {YA_DA_METNI} <span className="h-px flex-1 bg-line" />
          </div>
          <button type="button" onClick={guest} disabled={busy} className="btn btn-line w-full py-3 text-[15px]">
            {MISAFIR_GEZ_METNI}
          </button>
        </>
      )}
      <p className="mt-4 text-center text-[12px] leading-relaxed text-soft">
        Hesabınızla notlarınız, favorileriniz ve ölçümleriniz kullandığınız cihaza bağlı kalmaz.
        Misafir olarak biriktirdikleriniz, giriş yaptığınızda hesabınıza taşınır.
      </p>
      {STATIK && (
        <p role="note" className="mt-3 rounded-lg bg-wash px-3 py-2 text-center text-[12px] leading-relaxed text-soft">
          Bu, GitHub Pages statik sürümüdür: sunucu olmadığından hesap yalnızca bu tarayıcıda saklanır ve verileriniz cihazınızda kalır.
        </p>
      )}
    </div>
  );
}
