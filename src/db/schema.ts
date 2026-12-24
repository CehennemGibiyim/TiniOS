import { boolean, doublePrecision, integer, jsonb, pgTable, primaryKey, serial, smallint, text, timestamp, unique } from "drizzle-orm/pg-core";
import type { Affected, Provider, Recording, Signal, Source, Synth, VideoLang } from "@/lib/types";

const at = (name: string) => timestamp(name, { withTimezone: true }).notNull().defaultNow();

/** workspace = null → çekirdek arşiv; dolu → o çalışma alanının eklediği canlı. */
export const organisms = pgTable("organisms", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  workspace: text("workspace"),
  name: text("name").notNull(),
  latin: text("latin").notNull(),
  group: text("group").notNull(),
  habitat: text("habitat").notNull(),
  min: doublePrecision("freq_min").notNull(),
  peak: doublePrecision("freq_peak").notNull(),
  max: doublePrecision("freq_max").notNull(),
  signal: text("signal").$type<Signal>().notNull().default("ses"),
  band: boolean("band").notNull().default(false),
  basis: text("basis").notNull().default(""),
  origin: text("origin").notNull(),
  purpose: text("purpose").notNull(),
  humanLevel: smallint("human_level").notNull(),
  humanPath: text("human_path").notNull(),
  humanTitle: text("human_title").notNull(),
  humanText: text("human_text").notNull(),
  affected: jsonb("affected").$type<Affected[]>().notNull(),
  sources: jsonb("sources").$type<Source[]>().notNull(),
  synth: jsonb("synth").$type<Synth>().notNull(),
  recording: jsonb("recording").$type<Recording | null>(),
  image: text("image"),
  thumb: text("thumb"),
  imageCredit: text("image_credit"),
  imagePage: text("image_page"),
  createdAt: at("created_at"),
});

export const journalNotes = pgTable("journal_notes", {
  id: serial("id").primaryKey(),
  workspace: text("workspace").notNull(),
  ref: text("ref").notNull(),
  label: text("label").notNull(),
  body: text("body").notNull(),
  createdAt: at("created_at"),
});

export const journalFavorites = pgTable(
  "journal_favorites",
  {
    workspace: text("workspace").notNull(),
    ref: text("ref").notNull(),
    label: text("label").notNull(),
    latin: text("latin").notNull(),
    thumb: text("thumb"),
    createdAt: at("created_at"),
  },
  (t) => [primaryKey({ columns: [t.workspace, t.ref] })],
);

export const measurements = pgTable("measurements", {
  id: serial("id").primaryKey(),
  workspace: text("workspace").notNull(),
  ref: text("ref"),
  label: text("label").notNull(),
  peak: doublePrecision("peak").notNull(),
  low: doublePrecision("low").notNull(),
  high: doublePrecision("high").notNull(),
  source: text("source").$type<"mikrofon" | "dosya" | "kayit">().notNull(),
  spectrum: jsonb("spectrum").$type<number[]>().notNull(),
  createdAt: at("created_at"),
});

/** Sunucuda kayıtlardan ölçülen, herkesle paylaşılan frekans atlası */
export const atlas = pgTable("atlas", {
  taxonId: integer("taxon_id").primaryKey(),
  latin: text("latin").notNull(),
  name: text("name"),
  iconic: text("iconic"),
  thumb: text("thumb"),
  status: text("status").$type<"olculdu" | "belirsiz" | "acilamadi">().notNull(),
  peak: doublePrecision("peak"),
  low: doublePrecision("low"),
  high: doublePrecision("high"),
  sound: jsonb("sound").$type<{ url: string; credit: string; license: string; page: string }>(),
  measuredAt: at("measured_at"),
});

/** Belgesel arşivi. workspace = "" → ortak katalog; dolu → o çalışma alanının eklediği video. */
export const videos = pgTable(
  "videos",
  {
    id: serial("id").primaryKey(),
    workspace: text("workspace").notNull().default(""),
    provider: text("provider").$type<Provider>().notNull(),
    videoId: text("video_id").notNull(),
    kind: text("kind").$type<"video" | "playlist">().notNull(),
    classId: text("class_id").notNull(),
    title: text("title").notNull(),
    channel: text("channel").notNull(),
    lang: text("lang").$type<VideoLang>().notNull(),
    duration: integer("duration"),
    thumb: text("thumb"),
    createdAt: at("created_at"),
  },
  (t) => [unique("videos_workspace_provider_video_unique").on(t.workspace, t.provider, t.videoId)],
);

/** Kayıtlı kullanıcılar. Parola düz metin saklanmaz; bkz. src/lib/auth.ts (scrypt). */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  /** Küçük harfe çevrilmiş e-posta; girişte de böyle aranır. */
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: at("created_at"),
});

/** Oturumlar: istemciye yalnızca rastgele belirtecin kendisi gider, veritabanında SHA-256 özeti durur. */
export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** Oturumun açıldığı tarayıcı/cihaz bilgisi (Ayarlar'daki oturum listesi için) */
  userAgent: text("user_agent"),
  createdAt: at("created_at"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** Şifre sıfırlama belirteçleri: tek kullanımlık, 1 saat geçerli, özet olarak saklanır. */
export const passwordResets = pgTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: at("created_at"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** Küresel veri tabanlarından gelen yanıtların önbelleği */
export const apiCache = pgTable("api_cache", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  fetchedAt: at("fetched_at"),
});

