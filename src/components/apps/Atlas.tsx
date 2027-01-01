"use client";
import { apiFetch } from "@/lib/localApi";
import { useEffect, useRef, useState } from "react";
import { playBuffer, loadUrl, stop, useAudio } from "@/lib/audio";
import { count, fmt, toHz, toPos, ZONES, zoneOf } from "@/lib/freq";
import { ATLAS_GROUPS } from "@/lib/groups";
import { proxied } from "@/lib/media-hosts";
import { ISLENECEK_GRUP_ETIKETI, STATIK } from "@/lib/mode";
import { Icon, Loading, Thumb } from "../bits";
import { useOs } from "../os/context";

type Row = { taxonId: number; latin: string; name: string | null; iconic: string | null; thumb: string | null; status: "olculdu" | "belirsiz" | "acilamadi"; peak: number | null; low: number | null; high: number | null; sound: { url: string; credit: string; license: string; page: string } | null };
type Run = { group: number; done: number; total: number; current: string; errors: number };

export function Atlas() {
  const os = useOs();
  const au = useAudio();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [group, setGroup] = useState<number>(3);
  const [run, setRun] = useState<Run | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [shown, setShown] = useState(40);
  const alive = useRef(0);

  useEffect(() => {
    let dead = false;
    apiFetch("/api/atlas")
      .then((r) => r.json())
      .then((d) => !dead && setRows(d.rows))
      .catch(() => !dead && setMessage("Atlas yüklenemedi."));
    const token = alive;
    return () => {
      dead = true;
      token.current++; // pencere kapanınca işlem durur
    };
  }, []);

  const start = async () => {
    const mine = ++alive.current;
    setMessage(null);
    let errors = 0;
    /** İstek sınırında bir dakika bekleyip yeniden dener. */
    const call = async (url: string, init?: RequestInit) => {
      for (;;) {
        const res = await apiFetch(url, init);
        if (res.status !== 429 || alive.current !== mine) return res;
        setRun((r) => r && { ...r, current: "iNaturalist istek sınırı: 60 saniye bekleniyor" });
        setMessage("Veri kaynağının istek sınırına gelindi. Bir dakika sonra kendiliğinden sürecek.");
        await new Promise((done) => setTimeout(done, 60_000));
        if (alive.current !== mine) return res;
        setMessage(null);
      }
    };
    try {
      for (let page = 1; ; page++) {
        const r = await call(`/api/atlas?group=${group}&page=${page}`);
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        if (alive.current !== mine) return;
        let done = Math.min(d.total, (page - 1) * 100 + (Math.min(100, d.total - (page - 1) * 100) - d.queue.length));
        setRun({ group, done, total: d.total, current: "Sıradaki tür hazırlanıyor", errors });
        for (const id of d.queue as number[]) {
          const res = await call("/api/atlas", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ taxonId: id, group, page }) });
          const row = await res.json().catch(() => ({}));
          if (alive.current !== mine) return;
          if (row.daily) throw new Error(row.error);
          done++;
          if (res.ok) {
            setRows((list) => [...(list ?? []).filter((x) => x.taxonId !== row.taxonId), row as Row]);
            setRun({ group, done, total: d.total, current: `${(row as Row).name ?? (row as Row).latin}${row.peak ? `: ${fmt(row.peak)}` : ""}`, errors });
          } else if (++errors >= 8) throw new Error("Kaynaklar art arda yanıt vermedi. Biraz sonra sürdürün; işlenenler saklandı.");
          // veri kaynağına ve diğer pencerelere pay bırak
          await new Promise((ok) => setTimeout(ok, 900));
        }
        if (!d.more) break;
      }
      setMessage("Bu gruptaki bütün sesli türler işlendi.");
    } catch (e) {
      setMessage((e as Error).message || "İşlem durdu.");
    }
    if (alive.current === mine) setRun(null);
  };
  const pause = () => {
    alive.current++;
    setRun(null);
    setMessage("Duraklatıldı. İşlenenler saklandı; kaldığı yerden sürer.");
  };

  const measured = (rows ?? []).filter((r) => r.status === "olculdu" && r.peak).sort((a, b) => a.peak! - b.peak!);
  const play = (r: Row) => {
    const key = `dunya:${r.sound!.url}`;
    if (au.key === key) return stop();
    void playBuffer(key, r.name ?? r.latin, r.peak, () => loadUrl(proxied(r.sound!.url)), 1, proxied(r.sound!.url));
  };
  const open = (r: Row) => os.show({ kind: "dunya", id: r.taxonId, label: r.name ?? r.latin });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5 p-4 @3xl:p-6">
      <header>
        <h2 className="text-[26px] font-bold leading-tight">Frekans Atlası</h2>
        <p className="mt-1 max-w-[68ch] text-[14px]">Bir grup seçin; sistem sesli türlerin kayıtlarını tek tek indirip ölçer ve atlasa yazar. {STATIK ? "Statik sürümde kayıtlar sunucuda değil, bu cihazda saklanır; ölçüm yalnızca bu sekme açıkken sürer." : "Atlas herkes için saklanır. Pencere açık kaldıkça sürer: tür başına birkaç saniye, günde en çok 4.000 tür."}</p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <select className="field w-auto!" value={group} disabled={!!run} onChange={(e) => setGroup(Number(e.target.value))} aria-label={ISLENECEK_GRUP_ETIKETI}>
          {ATLAS_GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
        </select>
        {run ? (
          <button type="button" className="btn" onClick={pause}><Icon name="stop" size={14} fill />Duraklat</button>
        ) : (
          <button type="button" className="btn" onClick={() => void start()}><Icon name="play" size={14} fill />İşlemeyi başlat</button>
        )}
        {rows && <p className="ml-auto text-[13px] text-soft"><b className="text-ink tabular-nums">{count(measured.length)}</b> tür ölçüldü · {count(rows.length)} tür incelendi</p>}
      </div>

      {run && (
        <div role="status" className="rounded-lg bg-wash p-3">
          <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full bg-needle transition-[width]" style={{ width: `${(run.done / Math.max(1, run.total)) * 100}%` }} /></div>
          <p className="mt-2 flex flex-wrap justify-between gap-2 text-[13px]"><span className="min-w-0 truncate">{run.current}</span><span className="tabular-nums">{count(run.done)} / {count(run.total)} tür{run.errors ? ` · ${run.errors} hata` : ""}</span></p>
        </div>
      )}
      {message && <p role="status" className="rounded-lg bg-wash px-3 py-2 text-[14px]">{message}</p>}

      {!rows && !message && <Loading text="Atlas yükleniyor…" />}
      {rows && !measured.length && !run && <p className="max-w-[60ch]">Atlas henüz boş. “İşlemeyi başlat” ile ilk ölçümleri üretin.</p>}
      {measured.length > 0 && (
        <>
          <Map rows={measured} onPick={open} bins={18} className="@xl:hidden" />
          <Map rows={measured} onPick={open} bins={36} className="hidden @xl:block" />
          <ul className="divide-y divide-line border-y border-line">
            {measured.slice(0, shown).map((r) => (
              <li key={r.taxonId} className="flex items-center gap-3 py-2">
                <button type="button" onClick={() => play(r)} aria-label={`${r.name ?? r.latin} kaydını çal`} className={`grid size-10 shrink-0 place-items-center rounded-full text-white ${au.key === `dunya:${r.sound?.url}` ? "bg-needle" : "bg-ink"}`}>
                  <Icon name={au.key === `dunya:${r.sound?.url}` ? "stop" : "play"} size={14} fill />
                </button>
                <button type="button" onClick={() => open(r)} className="flex min-w-0 flex-1 items-center gap-3 text-left hover:underline">
                  <Thumb src={r.thumb} name={r.name ?? r.latin} size={40} hz={r.peak!} />
                  <span className="min-w-0"><span className="block truncate font-semibold leading-tight">{r.name ?? r.latin}</span><span className="block truncate text-[12px] text-soft">{r.sound?.credit} · {r.sound?.license}</span></span>
                </button>
                <span className="text-right">
                  <span className="block whitespace-nowrap font-bold tabular-nums" style={{ color: ZONES[zoneOf(r.peak!)].color }}>{fmt(r.peak!)}</span>
                  <span className="hidden whitespace-nowrap text-[11px] text-soft @xl:block">{fmt(r.low!)} – {fmt(r.high!)}</span>
                </span>
              </li>
            ))}
          </ul>
          {shown < measured.length && <button type="button" className="btn btn-line justify-self-start" onClick={() => setShown((n) => n + 100)}>Daha fazla göster ({count(measured.length - shown)})</button>}
          <p className="text-[12px] text-soft">Değerler tek bir gönüllü kaydından otomatik ölçülür ve yayımlanmış tür değeri değildir: kayıtta başka bir canlı baskınsa yanlış çıkabilir. Sesi uğultudan ayrışmayan türler ve {STATIK ? "tarayıcının" : "sunucunun"} açamadığı (ör. M4A) kayıtlar haritaya alınmaz.</p>
        </>
      )}
    </div>
  );
}

/** Ölçülen türlerin logaritmik frekans ekseninde yığılmış fotoğraf haritası */
function Map({ rows, onPick, bins: BINS, className }: { rows: Row[]; onPick: (r: Row) => void; bins: number; className: string }) {
  const lo = toPos(Math.min(80, rows[0].peak!));
  const hi = toPos(Math.max(16000, rows[rows.length - 1].peak!));
  const bins: Row[][] = Array.from({ length: BINS }, () => []);
  for (const r of rows) bins[Math.min(BINS - 1, Math.floor(((toPos(r.peak!) - lo) / (hi - lo)) * BINS))].push(r);
  const tall = Math.min(9, Math.max(...bins.map((b) => b.length)));
  return (
    <figure className={`min-w-0 rounded-xl bg-ink p-3 text-white ${className}`}>
      <div className="flex min-h-12 items-end gap-px">
        {bins.map((b, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col-reverse items-center gap-px">
            {b.slice(0, b.length > tall ? tall - 1 : tall).map((r) => (
              <button key={r.taxonId} type="button" onClick={() => onPick(r)} title={`${r.name ?? r.latin}: ${fmt(r.peak!)}`} aria-label={`${r.name ?? r.latin}: ${fmt(r.peak!)}`} className="aspect-square w-full max-w-6 overflow-hidden rounded-full ring-1 ring-white/30 hover:ring-2 hover:ring-white" style={{ background: ZONES[zoneOf(r.peak!)].light }}>
                {r.thumb && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.thumb} alt="" loading="lazy" className="size-full object-cover" />
                )}
              </button>
            ))}
            {b.length > tall && <span className="text-[11px] leading-none text-white/85">+{b.length - tall + 1}</span>}
          </div>
        ))}
      </div>
      <figcaption className="mt-1.5 flex justify-between border-t border-white/30 pt-1 text-[11px] tabular-nums text-white/85">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => <span key={t}>{fmt(Math.round(toHz(lo + (hi - lo) * t)))}</span>)}
      </figcaption>
    </figure>
  );
}
