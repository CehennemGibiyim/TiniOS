"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import type { Organism } from "@/lib/types";
import { GROUPS } from "@/lib/groups";
import { LEVELS } from "@/lib/freq";
import { PATTERNS } from "@/lib/synth";
import { useOs } from "../os/context";
import { ARSIVE_CANLI_EKLE_BASLIGI, ISTASYON_OLCUMU_AKTARILDI_METNI, CANLI_EKLE_ACIKLAMASI, ADI_ETIKETI, ADI_YER_TUTUCU, LATINCE_ADI_ETIKETI, LATINCE_ADI_IPUCU, LATINCE_ADI_YER_TUTUCU, GRUP_ALAN_ETIKETI, YASAM_ALANI_ETIKETI, YASAM_ALANI_YER_TUTUCU, FREKANS_HZ_BASLIGI, EN_DUSUK_ETIKETI, BASKIN_ETIKETI, EN_YUKSEK_ETIKETI, SESIN_BICIMI_ETIKETI, FOTOGRAF_ETIKETI, FOTOGRAF_IPUCU, NASIL_URETILIYOR_ETIKETI, NE_ISE_YARIYOR_ETIKETI, KIME_FAYDASI_VAR_BASLIGI, INSANA_FAYDASI_ETIKETI, KANIT_DUZEYI_ETIKETI, FAYDALANAN_CANLI_ETIKETI, BU_CANLIYA_ETKISI_ETIKETI, KAYNAK_BASLIGI_ETIKETI, KAYNAK_BAGLANTISI_ETIKETI, KAYNAK_BAGLANTISI_YER_TUTUCU, EKLENIYOR_METNI, ARSIVE_EKLE_METNI, taslakCanliOku, type TaslakCanli } from "@/lib/mode";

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
      <div><h2 className="text-[24px] font-bold">{ARSIVE_CANLI_EKLE_BASLIGI}</h2>{taslak && <p role="status" className="mt-1 rounded-lg bg-[#d5ecdf] px-3 py-2 text-[13px] text-[#0a4f35]">{ISTASYON_OLCUMU_AKTARILDI_METNI}</p>}<p className="mt-1 max-w-[60ch]">{CANLI_EKLE_ACIKLAMASI}</p></div>
      <div className="grid gap-4 @md:grid-cols-2">
        <F label={ADI_ETIKETI}><input className="field" name="name" required maxLength={80} placeholder={ADI_YER_TUTUCU} defaultValue={taslak?.label ?? ""} /></F>
        <F label={LATINCE_ADI_ETIKETI} hint={LATINCE_ADI_IPUCU}><input className="field" name="latin" maxLength={100} placeholder={LATINCE_ADI_YER_TUTUCU} /></F>
        <F label={GRUP_ALAN_ETIKETI}><select className="field" name="group">{GROUPS.map((g) => <option key={g}>{g}</option>)}</select></F>
        <F label={YASAM_ALANI_ETIKETI}><input className="field" name="habitat" maxLength={80} placeholder={YASAM_ALANI_YER_TUTUCU} /></F>
      </div>
      <fieldset className="grid gap-4 @md:grid-cols-3">
        <legend className="mb-2 text-[17px] font-bold">{FREKANS_HZ_BASLIGI}</legend>
        <F label={EN_DUSUK_ETIKETI}><input className="field" name="min" type="number" inputMode="decimal" min={1} max={1200000} step="any" required defaultValue={taslak?.min} /></F>
        <F label={BASKIN_ETIKETI}><input className="field" name="peak" type="number" inputMode="decimal" min={1} max={1200000} step="any" required defaultValue={taslak?.peak} /></F>
        <F label={EN_YUKSEK_ETIKETI}><input className="field" name="max" type="number" inputMode="decimal" min={1} max={1200000} step="any" required defaultValue={taslak?.max} /></F>
      </fieldset>
      <div className="grid gap-4 @md:grid-cols-2">
        <F label={SESIN_BICIMI_ETIKETI}><select className="field" name="pattern">{PATTERNS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></F>
        <F label={FOTOGRAF_ETIKETI} hint={FOTOGRAF_IPUCU}><input className="field" name="photo" type="file" accept="image/*" /></F>
        <F label={NASIL_URETILIYOR_ETIKETI}><textarea className="field" name="origin" maxLength={600} rows={2} /></F>
        <F label={NE_ISE_YARIYOR_ETIKETI}><textarea className="field" name="purpose" maxLength={600} rows={2} /></F>
      </div>
      <fieldset className="grid gap-4 @md:grid-cols-2">
        <legend className="mb-2 text-[17px] font-bold">{KIME_FAYDASI_VAR_BASLIGI}</legend>
        <F label={INSANA_FAYDASI_ETIKETI}><textarea className="field" name="humanText" maxLength={800} rows={2} /></F>
        <F label={KANIT_DUZEYI_ETIKETI}><select className="field" name="humanLevel">{LEVELS.map((l, i) => <option key={l} value={i}>{l}</option>)}</select></F>
        <F label={FAYDALANAN_CANLI_ETIKETI}><input className="field" name="who" maxLength={100} /></F>
        <F label={BU_CANLIYA_ETKISI_ETIKETI}><input className="field" name="whoText" maxLength={400} /></F>
        <F label={KAYNAK_BASLIGI_ETIKETI}><input className="field" name="sourceTitle" maxLength={200} /></F>
        <F label={KAYNAK_BAGLANTISI_ETIKETI}><input className="field" name="sourceUrl" type="url" maxLength={500} placeholder={KAYNAK_BAGLANTISI_YER_TUTUCU} /></F>
      </fieldset>
      {err && <p role="alert" className="rounded-md bg-[#fbdcd3] px-3 py-2 text-[14px]">{err}</p>}
      <div><button className="btn" disabled={busy}>{busy ? EKLENIYOR_METNI : ARSIVE_EKLE_METNI}</button></div>
    </form>
  );
}
