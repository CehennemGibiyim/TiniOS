"use client";
import { useState, type FormEvent } from "react";
import { STATIK, yolda, yerelHesap, yerelHesapYaz } from "@/lib/mode";

type Mode = "giris" | "kayit";

function guestWorkspace(): string | null {
  try {
    return localStorage.getItem("tinios-alan");
  } catch {
    return null;
  }
}

/** Giriş / kayıt formu: başarıda oturum çerezi sunucuda kurulur, misafir verisi hesaba taşınır. */
export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<Mode>("giris");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    // GitHub Pages gibi sunucusuz sürümde hesap yalnızca bu tarayıcıda tutulur.
    if (STATIK) {
      const onceki = yerelHesap();
      const eposta = email.trim();
      const ad = mode === "kayit" ? name.trim() : onceki && !onceki.guest && onceki.email.toLocaleLowerCase("tr") === eposta.toLocaleLowerCase("tr") ? onceki.name : eposta.split("@")[0] || "Kullanıcı";
      yerelHesapYaz({ name: ad, email: eposta, guest: false });
      try {
        localStorage.removeItem("tinios-alan");
      } catch {}
      window.location.href = yolda(next);
      return;
    }
    try {
      const r = await fetch(yolda(mode === "kayit" ? "/api/auth/kayit" : "/api/auth/giris"), {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, password, guestWorkspace: guestWorkspace() }),
      });
      const d = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) {
        setError(d.error ?? "Giriş yapılamadı. Yeniden deneyin.");
        return;
      }
      // Misafir kimliği artık hesapla eşleşti; yeni misafir gerekirse yeniden üretilir.
      try {
        localStorage.removeItem("tinios-alan");
      } catch {}
      window.location.href = yolda(next);
    } catch {
      setError("Sunucuya ulaşılamadı. Bağlantınızı denetleyip yeniden deneyin.");
    } finally {
      setBusy(false);
    }
  };

  const guest = async () => {
    setBusy(true);
    setError(null);
    try {
      if (STATIK) {
        yerelHesapYaz({ name: "Misafir", email: "", guest: true });
      } else {
        const r = await fetch(yolda("/api/auth/misafir"), { method: "POST", credentials: "same-origin" });
        if (!r.ok) throw new Error("guest");
      }
      window.location.href = yolda(next);
    } catch {
      setError("Misafir girişi açılamadı. Yeniden deneyin.");
      setBusy(false);
    }
  };

  const tab = (m: Mode, label: string) => (
    <button
      key={m}
      type="button"
      aria-pressed={mode === m}
      onClick={() => {
        setMode(m);
        setError(null);
      }}
      className={`flex-1 rounded-lg px-3 py-2 text-[14px] font-semibold ${mode === m ? "bg-ink text-white shadow" : "text-soft hover:bg-wash"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="w-full max-w-[420px] rounded-3xl bg-pane p-6 text-ink shadow-[0_24px_80px_rgb(0_0_0/0.45)] @sm:p-8">
      <div className="grid justify-items-center gap-2 text-center">
        <svg width="150" height="48" viewBox="0 0 220 70" aria-hidden="true">
          <path d="M5 35 Q30 8 55 35 T105 35 T155 35 T205 35" fill="none" stroke="#d93a16" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <p className="text-[34px] font-bold leading-none" style={{ fontStretch: "125%" }}>TınıOS</p>
        <p className="text-[13px] text-soft">Canlıların frekans işletim sistemine giriş</p>
      </div>

      <div className="mt-6 flex gap-1 rounded-xl bg-wash p-1" role="group" aria-label="Giriş ya da kayıt">
        {tab("giris", "Giriş yap")}
        {tab("kayit", "Kayıt ol")}
      </div>

      <form onSubmit={submit} className="mt-5 grid gap-4" noValidate={false}>
        {mode === "kayit" && (
          <div>
            <label htmlFor="ad" className="mb-1 block text-[13px] font-semibold">Adınız</label>
            <input id="ad" name="name" autoComplete="name" required minLength={2} maxLength={80} className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="ör. Elif Deniz" />
          </div>
        )}
        <div>
          <label htmlFor="eposta" className="mb-1 block text-[13px] font-semibold">E-posta</label>
          <input id="eposta" name="email" type="email" autoComplete="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ornek@eposta.com" />
        </div>
        <div>
          <label htmlFor="sifre" className="mb-1 block text-[13px] font-semibold">Şifre</label>
          <div className="relative">
            <input id="sifre" name="password" type={show ? "text" : "password"} autoComplete={mode === "kayit" ? "new-password" : "current-password"} required minLength={mode === "kayit" ? 8 : undefined} className="field pr-20" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "kayit" ? "En az 8 karakter" : "Şifreniz"} />
            <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} className="absolute inset-y-0 right-2 px-1 text-[12px] font-semibold text-soft hover:text-ink">
              {show ? "Gizle" : "Göster"}
            </button>
          </div>
          {mode === "kayit" && <p className="mt-1 text-[12px] text-soft">En az 8 karakter; uzun ve akılda kalıcı bir tümce önerilir.</p>}
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-[#fbdcd3] px-3 py-2 text-[13px] text-[#8b2209]">{error}</p>
        )}

        <button type="submit" disabled={busy} className="btn w-full py-3 text-[15px]">
          {busy ? "Bekleyin…" : mode === "kayit" ? "Hesabımı oluştur" : "Giriş yap"}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-[12px] font-semibold text-soft" aria-hidden="true">
        <span className="h-px flex-1 bg-line" /> ya da <span className="h-px flex-1 bg-line" />
      </div>
      <button type="button" onClick={guest} disabled={busy} className="btn btn-line w-full py-3 text-[15px]">
        Misafir olarak gez
      </button>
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
