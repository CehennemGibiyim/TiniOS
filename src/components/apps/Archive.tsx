"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import type { Organism } from "@/lib/types";
import { F_MAX, F_MIN, fmt, short, toHz, toPos, ZONES, zoneOf, type Zone } from "@/lib/freq";
import { HAZIR_ARALIKLAR, aralikAyni, aralikBasligi, aralikSecildiMetni, aralikTemizlendiMetni, CANLI_EKLE_METNI, SUZGEC_TEMIZLE_METNI, ARALIK_DUYURU_GECIKMESI_MS, ayarTekrarCarpani, ayarTekrarGecikmesi, OZET_ROZET_SURESI_MS, ARA_ETIKETI, BAGLANTI_KOPYALA_METNI, CETVEL_ISARETLERI, bosListeMetni, dinlemeSayacMetni, satirAcEtiketi, hazirDugmeStili, sesEtiketi, BANT_SECIM_ETIKETI, GRUP_ETIKETI, GRUP_TUM_METNI, SIRALAMA_ETIKETI, SIRALAMA_SECENEKLERI, noktaBasligi, noktaEtiketi, noktaSecimDuyurusu, noktaSinifi, BANT_SECIM_TUM_METNI, HARITA_DUGME_METNI, HARITA_GRUP_ETIKETI, HARITA_SURUKLE_IPUCU_METNI, HAZIRDA_BANDI_SEC_METNI, YALNIZCA_FAVORILER_METNI, bantIzgarasiBasligi, bantIzgarasiEtiketi, bantSecimMetni, HARITADA_GOSTER_ETIKETI, HARITADA_GOSTER_METNI, OZET_KAPAT_BASLIGI, OZET_KAPAT_ETIKETI, SURUKLEME_IPUCU_KAPAT_BASLIGI, SURUKLEME_IPUCU_KAPAT_ETIKETI, aralikOrani, ayarDugmeEtiketi, ayarDugmeMetni, bantAralikAdi, bantIpucuMetni, hzIpucuMetni, sinirGirdiEtiketi, sinirMetni, cipBasligi, cipEtiketi, cipMetni, hazirDugmeBasligi, hazirDugmeEtiketi, ozetRozetMetni, aralikAyristir, aralikDegeri, aralikIci, aralikKenari, aralikMetni, aralikOlcekle, aralikSayiMetni, aralikSayisi, bantSayisi, haritaKonumlari, hazirAralik, hazirAralikAnahtari } from "@/lib/harita";
import { GROUPS } from "@/lib/groups";
import { playOrganism, stop, useAudio } from "@/lib/audio";
import { Icon, Thumb } from "../bits";
import { useOs } from "../os/context";
import { norm } from "./search";
import { dinlemeSayaclari, dinlemeSayisi } from "@/lib/dinleme";
import { speakTurkish } from "@/lib/narration";
import { HARITA_BAGLANTISI_KOPYALANDI_METNI, HARITA_IPUCU_SIFIRLA_EVENT, HARITA_SURUKLE_IPUCU_KEY } from "@/lib/mode";

function urlAraligi(): [number, number] | null {
  try {
    const params = new URLSearchParams(window.location.search);
    return aralikAyristir(params.get("aralik")) ?? hazirAralik(params.get("hazir"));
  } catch {
    return null;
  }
}

type AyarUygula = (a: readonly [number, number] | null, carpan: number) => [number, number] | null;

const HAZIR_BANT: Record<string, Zone> = { insan: "ses", infra: "infra", ultra: "ultra" };
const BANT_TEMSILI: Record<Zone, number> = { infra: 10, ses: 1000, ultra: 100000 };

function haritaIpucuGorunduMu(): boolean {
  try {
    return localStorage.getItem(HARITA_SURUKLE_IPUCU_KEY) === "1";
  } catch {
    return true;
  }
}

function urlFavori(): boolean {
  try {
    const v = new URLSearchParams(window.location.search).get("favori");
    return v === "1" || v === "true";
  } catch {
    return false;
  }
}

function urlSira(): "frekans" | "isim" | "dinleme" {
  try {
    const v = new URLSearchParams(window.location.search).get("sira");
    return v === "isim" || v === "dinleme" ? v : "frekans";
  } catch {
    return "frekans";
  }
}

function aralikParametreleri(params: URLSearchParams, aralik: [number, number] | null): void {
  const anahtar = hazirAralikAnahtari(aralik);
  if (anahtar) {
    params.set("hazir", anahtar);
    params.delete("aralik");
  } else {
    params.delete("hazir");
    aralikParametreleri(params, aralik);
  }
}

function urlHazirBant(): boolean | null {
  try {
    const v = new URLSearchParams(window.location.search).get("hazirbant");
    if (v === "1" || v === "true") return true;
    if (v === "0" || v === "false") return false;
    return null;
  } catch {
    return null;
  }
}

function urlHaritaAcik(): boolean {
  try {
    const v = new URLSearchParams(window.location.search).get("harita");
    return v === "1" || v === "true";
  } catch {
    return false;
  }
}

function urlAra(): string {
  try {
    return new URLSearchParams(window.location.search).get("ara")?.trim().slice(0, 100) ?? "";
  } catch {
    return "";
  }
}

function urlGrup(): string {
  try {
    const v = new URLSearchParams(window.location.search).get("grup") ?? "";
    return (GROUPS as readonly string[]).includes(v) ? v : "";
  } catch {
    return "";
  }
}

function urlBant(): Zone | "" {
  try {
    const v = new URLSearchParams(window.location.search).get("bant");
    return v === "infra" || v === "ses" || v === "ultra" ? v : "";
  } catch {
    return "";
  }
}

export function Archive() {
  const os = useOs();
  const { organisms, haritaOdak, haritaOdakTemizle } = os;
  const favs = os.favorites.map((f) => f.ref);
  const selSlug = os.selection.kind === "arsiv" ? os.selection.slug : null;
  const onSelect = (o: Organism) => os.show({ kind: "arsiv", slug: o.slug });
  const onAdd = () => os.open("ekle");
  const [baslangicAra] = useState(urlAra);
  const [q, setQ] = useState(baslangicAra);
  const [baslangicGrup] = useState(urlGrup);
  const [group, setGroup] = useState(baslangicGrup);
  const [baslangicBant] = useState(urlBant);
  const [zone, setZone] = useState<Zone | "">(baslangicBant);
  const [baslangicFavori] = useState(urlFavori);
  const [fav, setFav] = useState(baslangicFavori);
  const [baslangicSira] = useState(urlSira);
  const [sort, setSort] = useState<"frekans" | "isim" | "dinleme">(baslangicSira);
  const [hazirBantAsma, setHazirBantAsma] = useState<boolean | null>(urlHazirBant);
  const hazirBantSec = hazirBantAsma ?? os.settings.hazirBant;
  const rozetSesOnay = os.settings.rozetSesOnay;
  const rozetSesKisa = os.settings.rozetSesKisa;
  const [baslangicAralik] = useState(urlAraligi);
  const [baslangicHarita] = useState(urlHaritaAcik);
  const [harita, setHarita] = useState(baslangicHarita || baslangicAralik !== null);
  const [aralik, setAralik] = useState<[number, number] | null>(baslangicAralik);
  const [aralikDuyuru, setAralikDuyuru] = useState("");
  const [duyurulanAralik, setDuyurulanAralik] = useState(() => (baslangicAralik ? baslangicAralik.join("-") : ""));
  const [sonAralik, setSonAralik] = useState<[number, number] | null>(baslangicAralik);
  // Son seçilen aralığı izle (render aşamasında hizalama desenidir).
  if (aralik && (sonAralik?.[0] !== aralik[0] || sonAralik?.[1] !== aralik[1])) setSonAralik(aralik);
  const [secimPct, setSecimPct] = useState<[number, number] | null>(null);
  const surukleRef = useRef<{ x0: number; tasindi: boolean } | null>(null);
  const surukleBittiRef = useRef(false);
  const haritaRef = useRef<HTMLDivElement>(null);
  const ipucuKapatRef = useRef<HTMLButtonElement>(null);
  const satirRefs = useRef(new Map<string, HTMLLIElement>());
  const aralikRef = useRef<[number, number] | null>(null);
  const [odakKaydir, setOdakKaydir] = useState(0);
  const [haritaKaydir, setHaritaKaydir] = useState(0);
  const [islenenOdak, setIslenenOdak] = useState(0);
  const [vurgu, setVurgu] = useState<{ slug: string; n: number } | null>(null);
  // Nokta tıklaması dosyayı açmaz: canlıyı seçer ve noktayı vurgular (dosya listedeki satırından açılır).
  const noktayiSec = (o: Organism) => {
    os.show({ kind: "arsiv", slug: o.slug }, { stay: true });
    setVurgu({ slug: o.slug, n: (vurgu?.n ?? 0) + 1 });
    setAralikDuyuru(noktaSecimDuyurusu(o.name, short(o), !!aralik && !aralikIci(o.peak, aralik)));
    satirRefs.current.get(o.slug)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const [satirVurgu, setSatirVurgu] = useState<{ slug: string; n: number } | null>(null);
  const [ozetRozet, setOzetRozet] = useState<{ aralik: [number, number]; sayi: number; yuzde: number } | null>(null);
  const [surukleIpucu, setSurukleIpucu] = useState(() => !haritaIpucuGorunduMu());
  const surukleIpucunuKapat = () => {
    setSurukleIpucu(false);
    try {
      localStorage.setItem(HARITA_SURUKLE_IPUCU_KEY, "1");
    } catch {}
  };
  const ozetiKapat = (sesli = false) => {
    setOzetRozet(null);
    if (sesli && rozetSesOnay) speakTurkish(rozetSesKisa ? "Tamam." : "Özet kapatıldı.", {});
  };
  const [sinirAnahtar, setSinirAnahtar] = useState(0);
  const [yazilan, setYazilan] = useState<{ lo: string | null; hi: string | null }>({ lo: null, hi: null });
  useEffect(() => {
    aralikRef.current = aralik;
  }, [aralik]);
  // Ayarlar'dan ipucu sıfırlanırsa (Arşiv açıksa) yeniden göster.
  useEffect(() => {
    const ac = () => {
      setSurukleIpucu(true);
      setHarita(true);
      setHaritaKaydir((n) => n + 1);
      setTimeout(() => {
        ipucuKapatRef.current?.focus({ preventScroll: true });
      }, 80);
    };
    window.addEventListener(HARITA_IPUCU_SIFIRLA_EVENT, ac);
    return () => window.removeEventListener(HARITA_IPUCU_SIFIRLA_EVENT, ac);
  }, []);
  const au = useAudio();
  const used = useMemo(() => GROUPS.filter((g) => organisms.some((o) => o.group === g)), [organisms]);
  const haritaListesi = organisms.filter((o) => (!q || norm(`${o.name} ${o.latin} ${o.habitat}`).includes(norm(q.trim()))) && (!group || o.group === group) && (!zone || zoneOf(o.peak) === zone) && (!fav || favs.includes(`o:${o.slug}`)));
  const sayimListesi = organisms.filter((o) => (!q || norm(`${o.name} ${o.latin} ${o.habitat}`).includes(norm(q.trim()))) && (!group || o.group === group) && (!fav || favs.includes(`o:${o.slug}`)));
  const list = haritaListesi.filter((o) => aralikIci(o.peak, aralik));
  const sirali = sort === "frekans" ? list : [...list].sort((a, b) =>
    sort === "isim" ? a.name.localeCompare(b.name, "tr") : dinlemeSayisi(b.slug) - dinlemeSayisi(a.slug) || a.peak - b.peak,
  );
  // au.key kasitli tetikleyici: ses degistiginde sayaclar guncellenir (memo icinde kullanilmaz).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dinlemeler = useMemo(() => dinlemeSayaclari(), [au.key]);
  // Masaüstündeki "Haritada göster" isteği: render aşamasında state'leri hizala
  // (effect içinde setState lint kuralına takılmaz, VideoLibrary deseniyle aynı).
  if (haritaOdak && haritaOdak.n !== islenenOdak) {
    const o = organisms.find((x) => x.slug === haritaOdak.slug);
    if (o) {
      setIslenenOdak(haritaOdak.n);
      setQ("");
      setGroup("");
      setZone(zoneOf(o.peak));
      setFav(false);
      setSort("frekans");
      setAralik([Math.max(1, o.peak / 2), o.peak * 2]);
      setHarita(true);
      setOdakKaydir(haritaOdak.n);
      setVurgu({ slug: o.slug, n: haritaOdak.n });
    }
  }
  useEffect(() => {
    if (!odakKaydir || !harita) return;
    const t = setTimeout(() => {
      haritaRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      haritaOdakTemizle();
      setOdakKaydir(0);
    }, 60);
    return () => clearTimeout(t);
  }, [odakKaydir, harita, haritaOdakTemizle]);
  // Çipteki "Haritada göster" haritayı açınca görünür alana kaydırır.
  useEffect(() => {
    if (!haritaKaydir || !harita) return;
    const t = setTimeout(() => {
      haritaRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      setHaritaKaydir(0);
    }, 60);
    return () => clearTimeout(t);
  }, [haritaKaydir, harita]);
  // Arşiv süzgeçlerini adrese yaz: bağlantı paylaşılırsa aynı görünüm açılır.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      aralikParametreleri(params, aralik);
      if (zone) params.set("bant", zone);
      else params.delete("bant");
      if (group) params.set("grup", group);
      else params.delete("grup");
      const ara = q.trim();
      if (ara) params.set("ara", ara.slice(0, 100));
      else params.delete("ara");
      if (fav) params.set("favori", "1");
      else params.delete("favori");
      if (sort !== "frekans") params.set("sira", sort);
      else params.delete("sira");
      if (harita) params.set("harita", "1");
      else params.delete("harita");
      if (hazirBantSec) params.set("hazirbant", "1");
      else params.delete("hazirbant");
      const qs = params.toString();
      history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
    } catch {}
  }, [aralik, selSlug, zone, group, q, fav, sort, harita, hazirBantSec]);
  // Odak halkası geçici: bitince liste satırına kısa bir vurgu devreder.
  useEffect(() => {
    if (!vurgu) return;
    const biten = vurgu;
    const t = setTimeout(() => {
      setVurgu(null);
      setSatirVurgu(biten);
    }, 2600);
    return () => clearTimeout(t);
  }, [vurgu]);
  useEffect(() => {
    if (!satirVurgu) return;
    satirRefs.current.get(satirVurgu.slug)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const t = setTimeout(() => setSatirVurgu(null), 1800);
    return () => clearTimeout(t);
  }, [satirVurgu]);
  // Sürükleme rozeti bitince kısa süre kalıcı özet olarak durur.
  useEffect(() => {
    if (!ozetRozet) return;
    const t = setTimeout(() => setOzetRozet(null), OZET_ROZET_SURESI_MS);
    return () => clearTimeout(t);
  }, [ozetRozet]);
  // Geçici işaretler (özet rozeti, odak halkası, satır vurgusu) Esc ile kapanır.
  // Yazma alanlarındayken ve sürükleme sürerken Esc beklenmedik davranmaz.
  useEffect(() => {
    if (!ozetRozet && !vurgu && !satirVurgu) return;
    const kapat = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || secimPct) return;
      const hedef = e.target instanceof HTMLElement ? e.target : null;
      if (hedef?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (rozetSesOnay) speakTurkish(rozetSesKisa ? "Tamam." : ozetRozet ? "Özet kapatıldı." : vurgu ? "Odak işareti kapatıldı." : "Vurgu kapatıldı.", {});
      setOzetRozet(null);
      setVurgu(null);
      setSatirVurgu(null);
    };
    window.addEventListener("keydown", kapat);
    return () => window.removeEventListener("keydown", kapat);
  }, [ozetRozet, vurgu, satirVurgu, secimPct, rozetSesOnay, rozetSesKisa]);
  const baglantiyiKopyala = async () => {
    const params = new URLSearchParams(window.location.search);
    const metin = aralikMetni(aralik);
    if (metin) params.set("aralik", metin);
    else params.delete("aralik");
    if (zone) params.set("bant", zone);
    else params.delete("bant");
    if (group) params.set("grup", group);
    else params.delete("grup");
    const ara = q.trim();
    if (ara) params.set("ara", ara.slice(0, 100));
    else params.delete("ara");
    if (fav) params.set("favori", "1");
    else params.delete("favori");
    if (sort !== "frekans") params.set("sira", sort);
    else params.delete("sira");
    if (harita) params.set("harita", "1");
    else params.delete("harita");
    if (hazirBantSec) params.set("hazirbant", "1");
    else params.delete("hazirbant");
    const qs = params.toString();
    const url = `${window.location.origin}${window.location.pathname}${qs ? `?${qs}` : ""}`;
    try {
      await navigator.clipboard.writeText(url);
      os.say(HARITA_BAGLANTISI_KOPYALANDI_METNI);
    } catch {
      os.say(url);
    }
  };
  const sinirUygula = (kenar: "lo" | "hi", metin: string) => {
    setYazilan((y) => (kenar === "lo" ? { ...y, lo: null } : { ...y, hi: null }));
    const v = aralikDegeri(metin);
    if (v === null || !aralik) {
      setSinirAnahtar((k) => k + 1);
      return;
    }
    const kisitli = Math.max(F_MIN, Math.min(F_MAX, v));
    if (kenar === "lo") setAralik([Math.min(kisitli, aralik[1]), aralik[1]]);
    else setAralik([aralik[0], Math.max(kisitli, aralik[0])]);
  };
  const bantEtiketi = (v: number | null) => (v === null ? "geçersiz" : bantSecimMetni(ZONES[zoneOf(v)].label, bantSayisi(sayimListesi, v)));
  const altBand = !aralik ? "" : yazilan.lo !== null ? bantEtiketi(aralikDegeri(yazilan.lo)) : bantEtiketi(aralik[0]);
  const ustBand = !aralik ? "" : yazilan.hi !== null ? bantEtiketi(aralikDegeri(yazilan.hi)) : bantEtiketi(aralik[1]);
  const ipucuLo = (yazilan.lo !== null ? aralikDegeri(yazilan.lo) : null) ?? aralik?.[0] ?? null;
  const ipucuHi = (yazilan.hi !== null ? aralikDegeri(yazilan.hi) : null) ?? aralik?.[1] ?? null;
  const onizlemeAralik: [number, number] | null = ipucuLo !== null && ipucuHi !== null ? [Math.min(ipucuLo, ipucuHi), Math.max(ipucuLo, ipucuHi)] : aralik;
  const aralikCanliSayisi = aralikSayisi(haritaListesi, onizlemeAralik);
  const tekrarRef = useRef<{ zaman: ReturnType<typeof setTimeout> | null } | null>(null);
  const basildiRef = useRef(false);
  const basilisBittiRef = useRef(0);
  const ayarDurdur = useCallback(() => {
    const kayit = tekrarRef.current;
    if (kayit?.zaman != null) clearTimeout(kayit.zaman);
    tekrarRef.current = null;
    basildiRef.current = false;
    basilisBittiRef.current = Date.now();
  }, []);
  useEffect(() => {
    window.addEventListener("pointerup", ayarDurdur);
    window.addEventListener("blur", ayarDurdur);
    return () => {
      window.removeEventListener("pointerup", ayarDurdur);
      window.removeEventListener("blur", ayarDurdur);
      ayarDurdur();
    };
  }, [ayarDurdur]);
  const ayarBasla = (uygula: AyarUygula) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    ayarDurdur();
    basildiRef.current = true;
    setAralik((onceki) => uygula(onceki, 1));
    const kayit: { zaman: ReturnType<typeof setTimeout> | null } = { zaman: null };
    let adim = 0;
    const dongu = () => {
      const simdiki = aralikRef.current;
      const sonraki = uygula(simdiki, ayarTekrarCarpani(adim));
      if (!sonraki || !simdiki || (sonraki[0] === simdiki[0] && sonraki[1] === simdiki[1])) {
        ayarDurdur();
        return;
      }
      setAralik(sonraki);
      adim++;
      kayit.zaman = setTimeout(dongu, ayarTekrarGecikmesi(adim));
    };
    kayit.zaman = setTimeout(dongu, 350);
    tekrarRef.current = kayit;
  };
  const ayarTikla = (uygula: AyarUygula) => () => {
    if (basildiRef.current || Date.now() - basilisBittiRef.current < 700) {
      basildiRef.current = false;
      return;
    }
    setAralik((onceki) => uygula(onceki, 1));
  };
  const ayarBitir = () => () => {
    const kayit = tekrarRef.current;
    if (kayit?.zaman != null) clearTimeout(kayit.zaman);
    tekrarRef.current = null;
    basildiRef.current = false;
    basilisBittiRef.current = Date.now();
  };
  const ayarOlaylari = (uygula: AyarUygula) => ({
    onPointerDown: ayarBasla(uygula),
    onPointerUp: ayarBitir(),
    onPointerLeave: ayarBitir(),
    onPointerCancel: ayarBitir(),
    onClick: ayarTikla(uygula),
  });
  const pctBas = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };
  const surukleBas = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const p = pctBas(e);
    surukleRef.current = { x0: p, tasindi: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    setSecimPct([p * 100, p * 100]);
  };
  const surukleDevam = (e: PointerEvent<HTMLDivElement>) => {
    const d = surukleRef.current;
    if (!d) return;
    const p = pctBas(e);
    if (Math.abs(p - d.x0) > 0.01) {
      d.tasindi = true;
      if (surukleIpucu) surukleIpucunuKapat();
    }
    setSecimPct([Math.min(d.x0, p) * 100, Math.max(d.x0, p) * 100]);
  };
  const surukleBit = () => {
    const d = surukleRef.current;
    surukleRef.current = null;
    const pct = secimPct;
    setSecimPct(null);
    if (d?.tasindi && pct) {
      const yeniAralik: [number, number] = [toHz(pct[0] / 100), toHz(pct[1] / 100)];
      setAralik(yeniAralik);
      const sayi = aralikSayisi(haritaListesi, yeniAralik);
      setOzetRozet({ aralik: yeniAralik, sayi, yuzde: aralikOrani(sayi, haritaListesi.length) });
      surukleBittiRef.current = true;
    }
  };
  const kaplamaPct: [number, number] | null = secimPct ?? (aralik ? [toPos(aralik[0]) * 100, toPos(aralik[1]) * 100] : null);
  const suruklemeAralik: [number, number] | null = secimPct && secimPct[1] - secimPct[0] > 0.01 ? [toHz(secimPct[0] / 100), toHz(secimPct[1] / 100)] : null;
  const suruklemeSayisi = suruklemeAralik ? aralikSayisi(haritaListesi, suruklemeAralik) : null;
  const suruklemeYuzde = suruklemeAralik ? aralikOrani(suruklemeSayisi ?? 0, haritaListesi.length) : 0;
  const rozetAralik = suruklemeAralik ?? ozetRozet?.aralik ?? null;
  const rozetSayi = suruklemeSayisi ?? ozetRozet?.sayi ?? 0;
  const rozetYuzde = suruklemeAralik ? suruklemeYuzde : ozetRozet?.yuzde ?? 0;
  const filtered = q || group || zone || fav || aralik || sort !== "frekans";
  const aralikTam = !!aralik && aralik[0] <= F_MIN && aralik[1] >= F_MAX;
  const aralikNokta = !!aralik && aralik[0] >= aralik[1];
  const aralikSolTam = !!aralik && aralik[0] <= F_MIN;
  const aralikSagTam = !!aralik && aralik[1] >= F_MAX;
  const hazirSecili = HAZIR_ARALIKLAR.find((h) => aralikAyni(aralik, h.aralik));
  const aralikYuzde = aralikOrani(list.length, haritaListesi.length);
  const aralikAnahtar = aralik ? `${aralik[0]}-${aralik[1]}` : "";
  const duyuruAltBand = aralik ? bantEtiketi(aralik[0]) : "";
  const duyuruUstBand = aralik ? bantEtiketi(aralik[1]) : "";
  const bantAdi = aralik ? bantAralikAdi(duyuruAltBand, duyuruUstBand) : "";
  const bantMetni = aralik ? ` (${bantAdi})` : "";
  const sonHazir = HAZIR_ARALIKLAR.find((h) => aralikAyni(sonAralik, h.aralik));
  const sonBantAdi = sonAralik ? bantAralikAdi(bantEtiketi(sonAralik[0]), bantEtiketi(sonAralik[1])) : "";
  const sonBantMetni = sonAralik ? `, ${sonBantAdi}` : "";
  // Çip değişimini (kısa gecikmeyle, basılı tutma sırasında boğmadan) canlı bölgeden duyurur.
  useEffect(() => {
    if (aralikAnahtar === duyurulanAralik) return;
    const metin = aralik
      ? aralikSecildiMetni(aralikBasligi(hazirSecili?.ad ?? null, bantAdi), aralik, hazirSecili ? "" : bantMetni, list.length, aralikYuzde)
      : aralikTemizlendiMetni(sonAralik ? aralikBasligi(sonHazir?.ad ?? null, sonBantAdi) : null, sonAralik, sonHazir ? "" : sonBantMetni);
    const t = setTimeout(() => {
      setDuyurulanAralik(aralikAnahtar);
      setAralikDuyuru(metin);
    }, ARALIK_DUYURU_GECIKMESI_MS);
    return () => clearTimeout(t);
  }, [aralikAnahtar, aralik, hazirSecili, list.length, aralikYuzde, duyurulanAralik, bantMetni, sonAralik, sonBantMetni, sonHazir, bantAdi, sonBantAdi]);
  const ayarDugmesiSinifi = "rounded-full bg-wash px-3 py-1 text-[13px] font-semibold hover:bg-line disabled:opacity-50 touch-none select-none";

  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 grid gap-2 border-b border-line bg-pane p-3">
        <input className="field" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={ARA_ETIKETI} aria-label={ARA_ETIKETI} />
        <span className="sr-only" role="status">{aralikDuyuru}</span>
        <div className="grid grid-cols-2 gap-2">
          <select className="field" value={group} onChange={(e) => setGroup(e.target.value)} aria-label={GRUP_ETIKETI}>
            <option value="">{GRUP_TUM_METNI}</option>
            {used.map((g) => <option key={g}>{g}</option>)}
          </select>
          <select className="field" value={zone} onChange={(e) => setZone(e.target.value as Zone | "")} aria-label={BANT_SECIM_ETIKETI}>
            <option value="">{BANT_SECIM_TUM_METNI}</option>
            {(Object.keys(ZONES) as Zone[]).map((z) => <option key={z} value={z}>{bantSecimMetni(ZONES[z].label, bantSayisi(sayimListesi, BANT_TEMSILI[z]))}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <label className="flex items-center gap-2 py-0.5 text-[13px]">
            <input type="checkbox" checked={fav} onChange={(e) => setFav(e.target.checked)} className="size-4 accent-ink" /> {YALNIZCA_FAVORILER_METNI}
          </label>
          <label className="flex items-center gap-2 py-0.5 text-[13px]">
            {SIRALAMA_ETIKETI}
            <select className="field w-auto py-1" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label={SIRALAMA_ETIKETI}>
              {SIRALAMA_SECENEKLERI.map((s) => <option key={s.deger} value={s.deger}>{s.metin}</option>)}
            </select>
          </label>
          <button type="button" aria-pressed={harita} onClick={() => setHarita((v) => !v)} className={`rounded-full px-3 py-1 text-[13px] font-semibold ${harita ? "bg-ink text-white" : "bg-wash hover:bg-line"}`}>{HARITA_DUGME_METNI}</button>
          <label className="flex items-center gap-2 py-0.5 text-[13px]">
            <input type="checkbox" checked={hazirBantSec} onChange={(e) => { setHazirBantAsma(e.target.checked); os.setSettings({ hazirBant: e.target.checked }); }} className="size-4 accent-ink" /> {HAZIRDA_BANDI_SEC_METNI}
          </label>
          {HAZIR_ARALIKLAR.map((h) => (
            <button key={h.anahtar} type="button" aria-pressed={aralikAyni(aralik, h.aralik)} aria-label={hazirDugmeEtiketi(h.ad, h.aralik)} title={hazirDugmeBasligi(h.ad, h.aralik)} onClick={() => { if (aralikAyni(aralik, h.aralik)) setAralik(null); else { setAralik([...h.aralik]); setHarita(true); if (hazirBantSec) setZone(HAZIR_BANT[h.anahtar]); } }} style={hazirDugmeStili(aralikAyni(aralik, h.aralik), ZONES[HAZIR_BANT[h.anahtar]].color, ZONES[HAZIR_BANT[h.anahtar]].tint)} className="rounded-full border px-3 py-1 text-[13px] font-semibold hover:opacity-90">{h.ad}</button>
          ))}
          {aralik && (
            <>
              <button type="button" onClick={() => setAralik(null)} aria-label={cipEtiketi(hazirSecili?.ad ?? null, aralik, list.length, aralikYuzde)} title={cipBasligi(aralik, list.length, aralikYuzde)} style={hazirSecili ? { background: ZONES[HAZIR_BANT[hazirSecili.anahtar]].color } : undefined} className="rounded-full bg-ink px-3 py-1 text-[13px] font-semibold text-white">
                {cipMetni(hazirSecili?.ad ?? null, aralik, list.length, aralikYuzde)}
              </button>
              {!harita && <button type="button" onClick={() => { setHarita(true); setHaritaKaydir((n) => n + 1); }} aria-label={HARITADA_GOSTER_ETIKETI} className={ayarDugmesiSinifi}>{HARITADA_GOSTER_METNI}</button>}
              <button type="button" disabled={aralikNokta} {...ayarOlaylari((a, c) => aralikOlcekle(a, Math.pow(0.8, c)))} aria-label={ayarDugmeEtiketi("aralik", "daralt")} className={ayarDugmesiSinifi}>{ayarDugmeMetni("aralik", "daralt")}</button>
              <button type="button" disabled={aralikTam} {...ayarOlaylari((a, c) => aralikOlcekle(a, Math.pow(1.25, c)))} aria-label={ayarDugmeEtiketi("aralik", "genislet")} className={ayarDugmesiSinifi}>{ayarDugmeMetni("aralik", "genislet")}</button>
              <button type="button" disabled={aralikSolTam} {...ayarOlaylari((a, c) => aralikKenari(a, "sol", Math.pow(0.8, c)))} aria-label={ayarDugmeEtiketi("sol", "genislet")} className={ayarDugmesiSinifi}>{ayarDugmeMetni("sol", "genislet")}</button>
              <button type="button" disabled={aralikNokta} {...ayarOlaylari((a, c) => aralikKenari(a, "sol", Math.pow(1.25, c)))} aria-label={ayarDugmeEtiketi("sol", "daralt")} className={ayarDugmesiSinifi}>{ayarDugmeMetni("sol", "daralt")}</button>
              <button type="button" disabled={aralikNokta} {...ayarOlaylari((a, c) => aralikKenari(a, "sag", Math.pow(0.8, c)))} aria-label={ayarDugmeEtiketi("sag", "daralt")} className={ayarDugmesiSinifi}>{ayarDugmeMetni("sag", "daralt")}</button>
              <button type="button" disabled={aralikSagTam} {...ayarOlaylari((a, c) => aralikKenari(a, "sag", Math.pow(1.25, c)))} aria-label={ayarDugmeEtiketi("sag", "genislet")} className={ayarDugmesiSinifi}>{ayarDugmeMetni("sag", "genislet")}</button>
              <label className="flex items-center gap-1.5 text-[13px]">{sinirMetni("lo")}
                <input key={`alt-${sinirAnahtar}-${aralik[0]}`} defaultValue={aralikSayiMetni(aralik[0])} type="text" inputMode="decimal" aria-label={sinirGirdiEtiketi("lo")} className="field w-24 py-1" onFocus={(e) => e.currentTarget.select()} onChange={(e) => setYazilan((y) => ({ ...y, lo: e.currentTarget.value }))} onBlur={(e) => e.currentTarget.value === aralikSayiMetni(aralik[0]) ? undefined : sinirUygula("lo", e.currentTarget.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
              </label>
              <label className="flex items-center gap-1.5 text-[13px]">{sinirMetni("hi")}
                <input key={`ust-${sinirAnahtar}-${aralik[1]}`} defaultValue={aralikSayiMetni(aralik[1])} type="text" inputMode="decimal" aria-label={sinirGirdiEtiketi("hi")} className="field w-24 py-1" onFocus={(e) => e.currentTarget.select()} onChange={(e) => setYazilan((y) => ({ ...y, hi: e.currentTarget.value }))} onBlur={(e) => e.currentTarget.value === aralikSayiMetni(aralik[1]) ? undefined : sinirUygula("hi", e.currentTarget.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
              </label>
              <span className="text-[12px] text-soft" aria-live="polite">{hzIpucuMetni(altBand, ustBand, aralikCanliSayisi)}</span>
            </>
          )}
          {(aralik || zone || group || q.trim() || fav || sort !== "frekans" || harita || hazirBantSec) && (
            <button type="button" onClick={() => void baglantiyiKopyala()} className="rounded-full bg-wash px-3 py-1 text-[13px] font-semibold hover:bg-line">{BAGLANTI_KOPYALA_METNI}</button>
          )}
          {zone && (
            <span className="text-[13px] text-soft">{bantIpucuMetni(ZONES[zone].label, bantSayisi(sayimListesi, BANT_TEMSILI[zone]))}</span>
          )}
        </div>
      </div>
      {harita && haritaListesi.length > 0 && (
        <div ref={haritaRef} className="relative mx-3 mt-3 h-36 shrink-0 touch-none overflow-hidden rounded-xl ring-1 ring-line" role="group" aria-label={HARITA_GRUP_ETIKETI} onPointerDown={surukleBas} onPointerMove={surukleDevam} onPointerUp={surukleBit} onPointerCancel={() => { surukleRef.current = null; setSecimPct(null); }}>
          {([["infra", `${toPos(20) * 100}%`, undefined], ["ses", `${toPos(20) * 100}%`, `${(toPos(20000) - toPos(20)) * 100}%`], ["ultra", `${toPos(20000) * 100}%`, undefined]] as const).map(([z, sol, gen]) => (
            <button
              key={z}
              type="button"
              onClick={() => { if (surukleBittiRef.current) { surukleBittiRef.current = false; return; } setZone(zone === z ? "" : z); }}
              aria-pressed={zone === z}
              aria-label={bantIzgarasiEtiketi(ZONES[z].label, bantSayisi(sayimListesi, BANT_TEMSILI[z]))}
              title={bantIzgarasiBasligi(ZONES[z].label, ZONES[z].hint, bantSayisi(sayimListesi, BANT_TEMSILI[z]))}
              className="absolute inset-y-0 cursor-pointer"
              style={{ left: z === "infra" ? 0 : sol, width: gen ?? (z === "infra" ? sol : undefined), right: z === "ultra" ? 0 : undefined, background: ZONES[z].tint, boxShadow: zone === z ? `inset 0 0 0 2px ${ZONES[z].color}` : undefined }}
            />
          ))}
          {kaplamaPct && <span className="pointer-events-none absolute inset-y-0 bg-needle/25" style={{ left: `${kaplamaPct[0]}%`, width: `${kaplamaPct[1] - kaplamaPct[0]}%` }} />}
          {rozetAralik && (
            <span className="pointer-events-none absolute left-1/2 top-7 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
              <span role={!suruklemeAralik && ozetRozet ? "status" : undefined}>{ozetRozetMetni(rozetAralik, rozetSayi, rozetYuzde)}</span>
              {!suruklemeAralik && ozetRozet && (
                <button type="button" aria-label={OZET_KAPAT_ETIKETI} title={OZET_KAPAT_BASLIGI} onClick={() => ozetiKapat(true)} onPointerDown={(e) => e.stopPropagation()} className="pointer-events-auto grid size-4 shrink-0 place-items-center rounded-full text-[11px] leading-none hover:bg-white/20">×</button>
              )}
            </span>
          )}
          {surukleIpucu && !rozetAralik && (
            <span className="pointer-events-none absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
              <span role="status">{HARITA_SURUKLE_IPUCU_METNI}</span>
              <button ref={ipucuKapatRef} type="button" aria-label={SURUKLEME_IPUCU_KAPAT_ETIKETI} title={SURUKLEME_IPUCU_KAPAT_BASLIGI} onClick={(e) => { e.stopPropagation(); surukleIpucunuKapat(); }} onPointerDown={(e) => e.stopPropagation()} className="pointer-events-auto grid size-4 shrink-0 place-items-center rounded-full text-[11px] leading-none hover:bg-white/20">×</button>
            </span>
          )}
          <span className="pointer-events-none absolute left-1.5 top-1 text-[10px] font-bold" style={{ color: ZONES.infra.color }}>{ZONES.infra.label}</span>
          <span className="pointer-events-none absolute top-1 text-[10px] font-bold" style={{ left: `calc(${toPos(20) * 100}% + 6px)`, color: ZONES.ses.color }}>{ZONES.ses.label}</span>
          <span className="pointer-events-none absolute right-1.5 top-1 text-[10px] font-bold" style={{ color: ZONES.ultra.color }}>{ZONES.ultra.label}</span>
          {haritaKonumlari(haritaListesi).map((n, i) => {
            const o = haritaListesi.find((x) => x.slug === n.slug)!;
            const disarida = !!aralik && !aralikIci(o.peak, aralik);
            const vurgulu = vurgu?.slug === o.slug;
            return (
              <button
                key={n.slug}
                type="button"
                title={noktaBasligi(o.name, short(o), o.slug === os.todaySlug, disarida)}
                aria-label={noktaEtiketi(o.name, short(o), disarida)}
                onClick={() => { if (surukleBittiRef.current) { surukleBittiRef.current = false; return; } noktayiSec(o); }}
                className={`absolute grid size-6 -translate-x-1/2 place-items-center ${disarida ? "opacity-25 saturate-0" : ""}`}
                style={{ left: `${n.yuzde}%`, bottom: `${22 + (i % 3) * 24}px` }}
              >
                {vurgulu && <span className="absolute size-6 animate-ping rounded-full border-2 border-needle/70" aria-hidden="true" />}
                <span className={`${noktaSinifi(o.slug === os.todaySlug, o.slug === selSlug)} rounded-full ring-2`} style={{ background: ZONES[zoneOf(o.peak)].color }} />
              </button>
            );
          })}
          {CETVEL_ISARETLERI.map((t2, i, arr) => (
            <span key={t2.metin} className={`absolute bottom-1 text-[10px] font-medium tabular-nums text-soft ${i === 0 ? "left-1" : i === arr.length - 1 ? "right-1" : "-translate-x-1/2"}`} style={i === 0 || i === arr.length - 1 ? undefined : { left: `${toPos(t2.hz) * 100}%` }}>{t2.metin}</span>
          ))}
        </div>
      )}
      {list.length ? (
        <ul className="grid flex-1 content-start gap-x-2 p-1.5 @xl:grid-cols-2 @4xl:grid-cols-3">
          {sirali.map((o) => {
            const on = !!au.key?.endsWith(`:${o.slug}`);
            const satirVurgulu = satirVurgu?.slug === o.slug;
            return (
              <li key={o.id} ref={(el) => { if (el) satirRefs.current.set(o.slug, el); else satirRefs.current.delete(o.slug); }} className={`flex items-center rounded-lg ${satirVurgulu ? "bg-needle/15 ring-1 ring-inset ring-needle/50" : o.slug === selSlug ? "bg-wash" : "hover:bg-wash"}`}>
                <button type="button" onClick={() => onSelect(o)} aria-label={satirAcEtiketi(o.name)} aria-current={o.slug === selSlug || undefined} className="flex min-w-0 flex-1 items-center gap-3 p-1.5 text-left">
                  <Thumb src={o.thumb} name={o.name} size={44} hz={o.peak} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold leading-tight">{o.name}</span>
                    <span className="mt-0.5 block text-[13px] font-medium tabular-nums" style={{ color: ZONES[zoneOf(o.peak)].color }}>{short(o)}{(dinlemeler[o.slug] ?? 0) > 0 && <span className="ml-2 font-semibold text-soft">{dinlemeSayacMetni(dinlemeler[o.slug] ?? 0)}</span>}</span>
                  </span>
                </button>
                <button type="button" aria-label={sesEtiketi(o.name, on)} onClick={() => (on ? stop() : playOrganism(o))} className={`mr-1 grid size-10 shrink-0 place-items-center rounded-full ${on ? "text-needle" : "text-soft hover:bg-wash hover:text-ink"}`}>
                  <Icon name={on ? "stop" : "play"} size={16} fill />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="grid flex-1 content-start gap-3 p-5 text-[14px]">
          <p>{bosListeMetni(fav && !favs.length)}</p>
          {filtered && <button type="button" className="btn btn-line" onClick={() => { setQ(""); setGroup(""); setZone(""); setFav(false); setSort("frekans"); setAralik(null); }}>{SUZGEC_TEMIZLE_METNI}</button>}
          <button type="button" className="btn" onClick={onAdd}>{CANLI_EKLE_METNI}</button>
        </div>
      )}
    </div>
  );
}
