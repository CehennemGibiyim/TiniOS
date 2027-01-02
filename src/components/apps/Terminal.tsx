"use client";
import { apiFetch } from "@/lib/localApi";
import { useEffect, useRef, useState } from "react";
import type { Selection, Stats, TaxonLite } from "@/lib/types";
import { count, fmt, short, zoneOf } from "@/lib/freq";
import { playOrganism, stop, sweep } from "@/lib/audio";
import { useOs, type AppId } from "../os/context";
import { ALINAMADI_NOKTALI_METNI, ARAMA_YAPILAMADI_METNI, CALISIYOR_METNI, KOMUT_ETIKETI, NUMARADA_SONUC_YOK_METNI, OTURUM_KAPATILIYOR_METNI, PENCERELER_DIZILDI_METNI, SES_DURDU_METNI, SONUC_YOK_METNI, TON_KULLANIM_METNI } from "@/lib/mode";
import { matchOrganisms, norm } from "./search";

const HELP = `ara <ad>      bütün canlılarda ara      (ara karınca)
aç <no|ad>    dosyasını aç             (aç 1)
çal <ad>      arşivdeki sesi çal       (çal mavi balina)
ton <hz>      istediğin frekansı dinle (ton 40000)
dur           sesi durdur
diz           açık pencereleri ızgaraya diz
liste [bant]  arşivi frekansa göre diz (liste infra | ses | ultra)
veri          küresel veri sayıları
ağaç · belgesel · arşiv · atlas · radyo · dinle · avcı · dosyalar · ayarlar
temizle       ekranı temizle
çıkış         oturumu kapatıp giriş ekranına dön`;
const APPS: Record<string, AppId> = { "ağaç": "agac", agac: "agac", belgesel: "belgesel", "arşiv": "arsiv", arsiv: "arsiv", radyo: "radyo", dinle: "istasyon", dil: "dil", "hayvan dili": "dil", avci: "avci", "avcı": "avci", oyun: "avci", tahmin: "avci", atlas: "atlas", dosyalar: "dosyalar", ayarlar: "ayarlar", "araştırma": "arastirma", arastirma: "arastirma" };

type Line = { t: "in" | "out" | "err"; s: string };

export function Terminal() {
  const os = useOs();
  const [lines, setLines] = useState<Line[]>([{ t: "out", s: "TınıOS uçbirimi. Komutlar için “yardım” yazın." }]);
  const [cmd, setCmd] = useState("");
  const [busy, setBusy] = useState(false);
  const past = useRef<string[]>([]);
  const at = useRef(0);
  const found = useRef<{ label: string; sel: Selection }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [lines, busy]);
  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, []);
  const print = (s: string, t: Line["t"] = "out") => setLines((l) => [...l.slice(-200), { t, s }]);

  const run = async (raw: string) => {
    const [head, ...rest] = raw.trim().split(/\s+/);
    const word = norm(head ?? "");
    const arg = rest.join(" ");
    print(`› ${raw}`, "in");
    if (!word) return;
    if (word === "yardım" || word === "yardim" || word === "help") return print(HELP);
    if (word === "temizle") return setLines([]);
    if (word === "çıkış" || word === "cikis") { print(OTURUM_KAPATILIYOR_METNI); void os.logout(); return; }
    if (APPS[word]) return os.open(APPS[word]);
    if (word === "dur") {
      stop();
      return print(SES_DURDU_METNI);
    }
    if (word === "diz") {
      os.dizPencereler();
      return print(PENCERELER_DIZILDI_METNI);
    }
    if (word === "ton") {
      const v = Number(arg.replace(",", "."));
      if (!(v >= 1 && v <= 1_300_000)) return print(TON_KULLANIM_METNI, "err");
      sweep(v);
      return print(`${fmt(v)} çalınıyor (${{ infra: "infrases", ses: "duyulabilir", ultra: "ultrases" }[zoneOf(v)]}). Durdurmak için “dur”.`);
    }
    if (word === "liste") {
      const band = { infra: "infra", ses: "ses", ultra: "ultra" }[norm(arg)];
      const list = os.organisms.filter((o) => !band || zoneOf(o.peak) === band);
      return print(list.map((o) => `${short(o).padStart(16)}  ${o.name}`).join("\n") || "Kayıt yok.");
    }
    if (word === "çal" || word === "cal") {
      const o = matchOrganisms(os.organisms, arg).sort((a, b) => a.name.length - b.name.length)[0];
      if (!o) return print(`Arşivde “${arg}” yok. Dünya kayıtları için: ara ${arg}`, "err");
      playOrganism(o);
      return print(`${o.name} çalınıyor: ${short(o)}`);
    }
    if (word === "ara" || word === "aç" || word === "ac") {
      if (!arg) return print(`Kullanım: ${word} <ad>`, "err");
      if (word !== "ara" && /^\d+$/.test(arg)) {
        const hit = found.current[Number(arg) - 1];
        if (!hit) return print(NUMARADA_SONUC_YOK_METNI, "err");
        os.show(hit.sel);
        return print(`${hit.label} açıldı.`);
      }
      setBusy(true);
      try {
        const local = matchOrganisms(os.organisms, arg).slice(0, 6).map((o) => ({ label: `${o.name} (${o.latin}) · ${short(o)}`, sel: { kind: "arsiv", slug: o.slug } as Selection }));
        const r = await apiFetch(`/api/yasam/ara?q=${encodeURIComponent(arg)}`);
        const d = await r.json();
        const world = r.ok ? (d as TaxonLite[]).slice(0, 10).map((t) => ({ label: `${t.name ?? t.latin} (${t.latin})${t.hz ? ` · ${fmt(t.hz)}` : ""}`, sel: (t.id ? { kind: "dunya", id: t.id, label: t.name ?? t.latin } : { kind: "dunya", latin: t.latin }) as Selection })) : [];
        found.current = [...local, ...world];
        if (!r.ok) print(d.error, "err");
        if (!found.current.length) print(SONUC_YOK_METNI, "err");
        else if (word === "ara") print(`${found.current.map((f, i) => `${String(i + 1).padStart(2)}. ${f.label}`).join("\n")}\nAçmak için: aç <no>`);
        else {
          os.show(found.current[0].sel);
          print(`${found.current[0].label} açıldı.`);
        }
      } catch {
        print(ARAMA_YAPILAMADI_METNI, "err");
      }
      return setBusy(false);
    }
    if (word === "veri") {
      setBusy(true);
      try {
        const r = await apiFetch("/api/istatistik");
        const s = (await r.json()) as Stats & { error?: string };
        if (!r.ok) print(s.error ?? "Alınamadı.", "err");
        else print(s.kingdoms.map((k) => `${k.name.padEnd(12)} ${count(k.known).padStart(10)} tür ${count(k.recorded).padStart(7)} sesli`).join("\n") + `\nToplam ${count(s.known)} tür adı, ${count(s.recorded)} sesli, ${count(s.measured ?? 0)} tanesi atlasta ölçüldü.`);
      } catch {
        print(ALINAMADI_NOKTALI_METNI, "err");
      }
      return setBusy(false);
    }
    print(`“${head}” komutu yok. “yardım” yazın.`, "err");
  };

  return (
    <div className="min-h-full bg-[#07110c] p-3 font-mono text-[13px] leading-relaxed text-[#bfe8cf]" onClick={() => input.current?.focus({ preventScroll: true })}>
      <div role="log">
        {lines.map((l, i) => <pre key={i} className={`whitespace-pre-wrap break-words font-mono ${l.t === "in" ? "mt-2 text-white" : l.t === "err" ? "text-[#ff9f86]" : ""}`}>{l.s}</pre>)}
        {busy && <p>{CALISIYOR_METNI}</p>}
      </div>
      <form
        className="mt-2 flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy || !cmd.trim()) return;
          past.current.push(cmd);
          at.current = past.current.length;
          void run(cmd);
          setCmd("");
        }}
      >
        <span aria-hidden="true">›</span>
        <input
          ref={input} value={cmd} onChange={(e) => setCmd(e.target.value)} aria-label={KOMUT_ETIKETI} autoCapitalize="off" autoCorrect="off" spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-[16px] text-white caret-[#86dcb0] outline-none lg:text-[13px]"
          onKeyDown={(e) => {
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            e.preventDefault();
            at.current = Math.max(0, Math.min(past.current.length, at.current + (e.key === "ArrowUp" ? -1 : 1)));
            setCmd(past.current[at.current] ?? "");
          }}
        />
      </form>
      <div ref={end} />
    </div>
  );
}
