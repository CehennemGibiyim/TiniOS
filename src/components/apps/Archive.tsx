"use client";
import { useMemo, useState } from "react";
import type { Organism } from "@/lib/types";
import { short, ZONES, zoneOf, type Zone } from "@/lib/freq";
import { GROUPS } from "@/lib/groups";
import { playOrganism, stop, useAudio } from "@/lib/audio";
import { Icon, Thumb } from "../bits";
import { useOs } from "../os/context";
import { norm } from "./search";

export function Archive() {
  const os = useOs();
  const { organisms } = os;
  const favs = os.favorites.map((f) => f.ref);
  const selSlug = os.selection.kind === "arsiv" ? os.selection.slug : null;
  const onSelect = (o: Organism) => os.show({ kind: "arsiv", slug: o.slug });
  const onAdd = () => os.open("ekle");
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [zone, setZone] = useState<Zone | "">("");
  const [fav, setFav] = useState(false);
  const au = useAudio();
  const used = useMemo(() => GROUPS.filter((g) => organisms.some((o) => o.group === g)), [organisms]);
  const list = organisms.filter((o) => (!q || norm(`${o.name} ${o.latin} ${o.habitat}`).includes(norm(q.trim()))) && (!group || o.group === group) && (!zone || zoneOf(o.peak) === zone) && (!fav || favs.includes(`o:${o.slug}`)));
  const filtered = q || group || zone || fav;

  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 grid gap-2 border-b border-line bg-pane p-3">
        <input className="field" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Canlı ara" aria-label="Canlı ara" />
        <div className="grid grid-cols-2 gap-2">
          <select className="field" value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Grup">
            <option value="">Tüm gruplar</option>
            {used.map((g) => <option key={g}>{g}</option>)}
          </select>
          <select className="field" value={zone} onChange={(e) => setZone(e.target.value as Zone | "")} aria-label="Frekans bandı">
            <option value="">Tüm bantlar</option>
            {(Object.keys(ZONES) as Zone[]).map((z) => <option key={z} value={z}>{ZONES[z].label}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 py-0.5 text-[13px]">
          <input type="checkbox" checked={fav} onChange={(e) => setFav(e.target.checked)} className="size-4 accent-ink" /> Yalnızca favoriler
        </label>
      </div>
      {list.length ? (
        <ul className="grid flex-1 content-start gap-x-2 p-1.5 @xl:grid-cols-2 @4xl:grid-cols-3">
          {list.map((o) => {
            const on = !!au.key?.endsWith(`:${o.slug}`);
            return (
              <li key={o.id} className={`flex items-center rounded-lg ${o.slug === selSlug ? "bg-[#dde9e1]" : "hover:bg-wash"}`}>
                <button type="button" onClick={() => onSelect(o)} aria-current={o.slug === selSlug || undefined} className="flex min-w-0 flex-1 items-center gap-3 p-1.5 text-left">
                  <Thumb src={o.thumb} name={o.name} size={44} hz={o.peak} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold leading-tight">{o.name}</span>
                    <span className="mt-0.5 block text-[13px] font-medium tabular-nums" style={{ color: ZONES[zoneOf(o.peak)].color }}>{short(o)}</span>
                  </span>
                </button>
                <button type="button" aria-label={on ? `${o.name} sesini durdur` : `${o.name} sesini çal`} onClick={() => (on ? stop() : playOrganism(o))} className={`mr-1 grid size-10 shrink-0 place-items-center rounded-full ${on ? "text-needle" : "text-soft hover:bg-white hover:text-ink"}`}>
                  <Icon name={on ? "stop" : "play"} size={16} fill />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="grid flex-1 content-start gap-3 p-5 text-[14px]">
          <p>{fav && !favs.length ? "Henüz favoriniz yok. Bir canlının sayfasındaki yıldıza basarak ekleyin." : "Bu ölçütlere uyan canlı yok."}</p>
          {filtered && <button type="button" className="btn btn-line" onClick={() => { setQ(""); setGroup(""); setZone(""); setFav(false); }}>Süzgeçleri temizle</button>}
          <button type="button" className="btn" onClick={onAdd}>Bu canlıyı siz ekleyin</button>
        </div>
      )}
    </div>
  );
}
