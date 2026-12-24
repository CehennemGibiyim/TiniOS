export type Affected = { who: string; effect: "fayda" | "zarar" | "bilgi"; text: string };
export type Source = { title: string; url: string };

/** Ses olayı: f gerçek Hz (d süresine yayılan noktalar), t ve d duyulan saniye. */
export type SynthEvent = {
  t: number;
  d: number;
  f: number[];
  g?: number;
  /** harmonik genlikleri, 1. harmonikten başlar */
  h?: number[];
  /** 0..1 gürültü karışımı */
  n?: number;
  /** genlik modülasyonu [Hz, derinlik] */
  am?: [number, number];
  a?: number;
  r?: number;
};
export type Synth = { dur: number; shift: number; ev: SynthEvent[]; note?: string };

export type Recording = {
  url: string;
  credit: string;
  license: string;
  page: string;
  /** Dosyadaki frekans ÷ gerçek frekans. null: bilinmiyor */
  scale: number | null;
  /** Oynatma hızı */
  rate: number;
  note: string;
  /** Dosyadan ölçülüp gerçek ölçeğe çevrilen baskın frekans (Hz) */
  measured?: number;
};

export type HumanPath = "doğrudan" | "dolaylı" | "bilimsel" | "uyarı" | "yok";
/** Gösterilen sayının ne olduğu */
export type Signal = "ses" | "ultrases" | "titreşim" | "hareket" | "algı";

export type OrganismInput = {
  slug: string;
  name: string;
  latin: string;
  group: string;
  habitat: string;
  min: number;
  peak: number;
  max: number;
  signal: Signal;
  /** true: tek bir baskın değer yok, aralık gösterilir */
  band: boolean;
  basis: string;
  origin: string;
  purpose: string;
  humanLevel: number;
  humanPath: string;
  humanTitle: string;
  humanText: string;
  affected: Affected[];
  sources: Source[];
  synth: Synth;
  recording: Recording | null;
  image: string | null;
  thumb: string | null;
  imageCredit: string | null;
  imagePage: string | null;
};
export type Organism = OrganismInput & { id: number; own: boolean };

/** ref: "o:slug" (arşiv), "t:123" (iNaturalist), "l:Latince ad" (yalnızca GBIF) */
export type Note = { id: number; ref: string; label: string; body: string; createdAt: string };
export type Favorite = { ref: string; label: string; latin: string; thumb: string | null };
export type Measurement = { id: number; ref: string | null; label: string; peak: number; low: number; high: number; source: "mikrofon" | "dosya" | "kayit"; spectrum: number[]; createdAt: string };

export type Selection = { kind: "arsiv"; slug: string } | { kind: "dunya"; id?: number; latin?: string; label?: string };

export type TaxonLite = { id: number | null; latin: string; name: string | null; rank: string; iconic: string | null; thumb: string | null; count: number | null; /** Frekans Atlası ölçümü (Hz) */ hz?: number };
export type Branch = { node: TaxonLite; path: TaxonLite[]; children: TaxonLite[]; childTotal: number; sounds: TaxonLite[]; soundTotal: number };
export type WorldSound = { url: string; type: string; credit: string; license: string; place: string | null; date: string | null; page: string; species: string | null };
export type Dossier = {
  id: number | null;
  latin: string;
  name: string | null;
  rank: string;
  iconic: string | null;
  path: TaxonLite[];
  image: string | null;
  imageCredit: string | null;
  /** Lisans fotoğrafın dönüştürülmesine izin veriyor mu (portre için) */
  portraitOk: boolean;
  summary: string | null;
  wikipedia: string | null;
  status: string | null;
  observations: number | null;
  sounds: WorldSound[];
  source: "iNaturalist" | "GBIF";
  page: string;
  /** Frekans Atlası’nda sunucuda ölçülmüş değer */
  atlas?: { peak: number; low: number; high: number; credit: string; license: string; page: string } | null;
};
export type Stats = { at: string; kingdoms: { name: string; inatId: number; known: number; recorded: number }[]; known: number; recorded: number; /** Atlasta ölçülen tür sayısı */ measured?: number };
export type SoundKind = "kayit" | "model" | "ton";

/** Giriş yapmış kullanıcı ya da misafir; işletim sistemi kabuğu bunu taşır. */
export type Account = { name: string; email: string; guest: boolean };

export type DocTarget =
  | { kind: "arsiv"; slug: string; label?: string; focus?: boolean }
  | { kind: "dunya"; id?: number; latin?: string; label?: string; focus?: boolean };

export type Provider = "youtube" | "dailymotion" | "archive" | "vimeo";
export type VideoLang = "tr" | "tr-alt" | "en" | "bilinmiyor";
/** Belgesel arşivindeki bir video; sitede kaynağın kendi oynatıcısıyla izlenir. */
export type LibraryVideo = {
  /** Katalogda kayıtlıysa veritabanı numarası */
  dbId: number | null;
  provider: Provider;
  id: string;
  kind: "video" | "playlist";
  classId: string;
  title: string;
  channel: string;
  lang: VideoLang;
  /** saniye */
  duration: number | null;
  thumb: string | null;
  own: boolean;
};
export type SourceState = { provider: Provider; state: "ok" | "hata" | "anahtar-yok"; count: number };
export type SpeciesVideos = { title: string; latin: string; classId: string; matches: LibraryVideo[]; /** Yakın akrabalarının belgeselleri */ kin: LibraryVideo[]; sources: SourceState[] };
