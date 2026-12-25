"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import type { Organism } from "@/lib/types";
import { GROUPS } from "@/lib/groups";
import { LEVELS } from "@/lib/freq";
import { PATTERNS } from "@/lib/synth";
import { useOs } from "../os/context";
import { taslakCanliOku, type TaslakCanli } from "@/lib/mode";

async function shrink(file: File): Promise<string> {
  const b = await createImageBitmap(file);
  const k = Math.min(1, 900 / Math.max(b.width, b.height));
  const c = document.createElement("canvas");
  c.width = Math.round(b.width * k);
  c.height = Math.round(b.height * k);
  c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.78);
}

const F = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className="grid content-start gap-1"><span className="text-[14px] font-semibold">{label}</span>{children}{hint && <span className="text-[12px] leading-snug text-soft">{hint}</span>}</label>
);

export function AddForm() {
  const { api, addOrganism } = useOs();
  // İstasyon ölçümünden gelen taslak: ilk açılışta bir kez okunur ve forma işlenir.
  const [taslak, setTaslak] = useState<TaslakCanli | null>(null);
  const [taslakOkundu, setTaslakOkundu] = useState(false);
  if (!taslakOkundu) {
    setTaslakOkundu(true);
    const t = typeof window === "undefined" ? null : taslakCanliOku();
    if (t) setTaslak(t);
  }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("photo");
    fd.delete("photo");
    setBusy(true);
    setErr(null);
    try {
      let image: string | null = null;
      if (file instanceof File && file.size) {
        try {
          image = await shrink(file);
        } catch {
          throw new Error("Fotoğraf açılamadı. JPG ya da PNG deneyin.");
        }
      }
      addOrganism(await api<Organism>("/api/organisms", { method: "POST", body: JSON.stringify({ ...Object.fromEntries(fd), image }) }));
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  };
  return (
    <form key={taslak ? "taslakli" : "bos"} onSubmit={submit} className="grid gap-5 p-4 @md:p-6">
      <div><h2 className="text-[24px] font-bold">Arşive canlı ekle</h2>{taslak && <p role="status" className="mt-1 rounded-lg bg-[#d5ecdf] px-3 py-2 text-[13px] text-[#0a4f35]">İstasyon ölçümünüz aktarıldı: frekans değerlerini denetleyip adını ve grubunu doldurun.</p>}<p className="mt-1 max-w-[60ch]">Frekans aralığını yazın; ses modeli ve frekans portresi kendiliğinden oluşur. Eklediğiniz canlıyı yalnızca bu tarayıcıda siz görürsünüz.</p></div>
      <div className="grid gap-4 @md:grid-cols-2">
        <F label="Adı"><input className="field" name="name" required maxLength={80} placeholder="Leylek" defaultValue={taslak?.label ?? ""} /></F>
        <F label="Latince adı" hint="Makale taraması için gerekli."><input className="field" name="latin" maxLength={100} placeholder="Ciconia ciconia" /></F>
        <F label="Grup"><select className="field" name="group">{GROUPS.map((g) => <option key={g}>{g}</option>)}</select></F>
        <F label="Yaşam alanı"><input className="field" name="habitat" maxLength={80} placeholder="Sulak alan" /></F>
      </div>
      <fieldset className="grid gap-4 @md:grid-cols-3">
        <legend className="mb-2 text-[17px] font-bold">Frekans (Hz)</legend>
        <F label="En düşük"><input className="field" name="min" type="number" inputMode="decimal" min={1} max={1200000} step="any" required defaultValue={taslak?.min} /></F>
        <F label="Baskın"><input className="field" name="peak" type="number" inputMode="decimal" min={1} max={1200000} step="any" required defaultValue={taslak?.peak} /></F>
        <F label="En yüksek"><input className="field" name="max" type="number" inputMode="decimal" min={1} max={1200000} step="any" required defaultValue={taslak?.max} /></F>
      </fieldset>
      <div className="grid gap-4 @md:grid-cols-2">
        <F label="Sesin biçimi"><select className="field" name="pattern">{PATTERNS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></F>
        <F label="Fotoğraf" hint="İsteğe bağlı. Yoksa frekans deseni çizilir."><input className="field" name="photo" type="file" accept="image/*" /></F>
        <F label="Nasıl üretiliyor"><textarea className="field" name="origin" maxLength={600} rows={2} /></F>
        <F label="Ne işe yarıyor"><textarea className="field" name="purpose" maxLength={600} rows={2} /></F>
      </div>
      <fieldset className="grid gap-4 @md:grid-cols-2">
        <legend className="mb-2 text-[17px] font-bold">Kime faydası var</legend>
        <F label="İnsana faydası"><textarea className="field" name="humanText" maxLength={800} rows={2} /></F>
        <F label="Kanıt düzeyi"><select className="field" name="humanLevel">{LEVELS.map((l, i) => <option key={l} value={i}>{l}</option>)}</select></F>
        <F label="Faydalanan canlı"><input className="field" name="who" maxLength={100} /></F>
        <F label="Bu canlıya etkisi"><input className="field" name="whoText" maxLength={400} /></F>
        <F label="Kaynak başlığı"><input className="field" name="sourceTitle" maxLength={200} /></F>
        <F label="Kaynak bağlantısı"><input className="field" name="sourceUrl" type="url" maxLength={500} placeholder="https://" /></F>
      </fieldset>
      {err && <p role="alert" className="rounded-md bg-[#fbdcd3] px-3 py-2 text-[14px]">{err}</p>}
      <div><button className="btn" disabled={busy}>{busy ? "Ekleniyor…" : "Arşive ekle"}</button></div>
    </form>
  );
}
