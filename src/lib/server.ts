import { createHash } from "node:crypto";
import { and, asc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { atlas, organisms, sessions, users, videos } from "@/db/schema";
import videoSeed from "@/data/videos.json";
import atlasSeed from "@/data/atlas-seed.json";
import { seed } from "@/data/species";
import type { Organism, Provider, VideoLang } from "./types";

let seeded: Promise<void> | null = null;

/** Boş veritabanında tabloları kurar; src/db/schema.ts ile aynı yapıdadır. */
const DDL = sql.raw(`
CREATE TABLE IF NOT EXISTS "organisms" (
  "id" serial PRIMARY KEY NOT NULL, "slug" text NOT NULL, "workspace" text, "name" text NOT NULL, "latin" text NOT NULL,
  "group" text NOT NULL, "habitat" text NOT NULL, "freq_min" double precision NOT NULL, "freq_peak" double precision NOT NULL, "freq_max" double precision NOT NULL,
  "origin" text NOT NULL, "purpose" text NOT NULL, "human_level" smallint NOT NULL, "human_path" text NOT NULL, "human_title" text NOT NULL, "human_text" text NOT NULL,
  "affected" jsonb NOT NULL, "sources" jsonb NOT NULL, "synth" jsonb NOT NULL, "recording" jsonb, "image" text, "thumb" text, "image_credit" text, "image_page" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL, CONSTRAINT "organisms_slug_unique" UNIQUE("slug")
);
ALTER TABLE "organisms" ADD COLUMN IF NOT EXISTS "signal" text DEFAULT 'ses' NOT NULL;
ALTER TABLE "organisms" ADD COLUMN IF NOT EXISTS "band" boolean DEFAULT false NOT NULL;
ALTER TABLE "organisms" ADD COLUMN IF NOT EXISTS "basis" text DEFAULT '' NOT NULL;
CREATE TABLE IF NOT EXISTS "journal_notes" (
  "id" serial PRIMARY KEY NOT NULL, "workspace" text NOT NULL, "ref" text NOT NULL, "label" text NOT NULL, "body" text NOT NULL, "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS "journal_favorites" (
  "workspace" text NOT NULL, "ref" text NOT NULL, "label" text NOT NULL, "latin" text NOT NULL, "thumb" text, "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "journal_favorites_workspace_ref_pk" PRIMARY KEY("workspace","ref")
);
CREATE TABLE IF NOT EXISTS "measurements" (
  "id" serial PRIMARY KEY NOT NULL, "workspace" text NOT NULL, "ref" text, "label" text NOT NULL, "peak" double precision NOT NULL, "low" double precision NOT NULL, "high" double precision NOT NULL,
  "source" text NOT NULL, "spectrum" jsonb NOT NULL, "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS "atlas" (
  "taxon_id" integer PRIMARY KEY NOT NULL, "latin" text NOT NULL, "name" text, "iconic" text, "thumb" text, "status" text NOT NULL,
  "peak" double precision, "low" double precision, "high" double precision, "sound" jsonb, "measured_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS "videos" (
  "id" serial PRIMARY KEY NOT NULL, "workspace" text DEFAULT '' NOT NULL, "provider" text NOT NULL, "video_id" text NOT NULL, "kind" text NOT NULL, "class_id" text NOT NULL,
  "title" text NOT NULL, "channel" text NOT NULL, "lang" text NOT NULL, "duration" integer, "thumb" text, "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "videos_workspace_provider_video_unique" UNIQUE("workspace","provider","video_id")
);
CREATE TABLE IF NOT EXISTS "users" (
  "id" serial PRIMARY KEY NOT NULL, "name" text NOT NULL, "email" text NOT NULL, "password_hash" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL, CONSTRAINT "users_email_unique" UNIQUE("email")
);
CREATE TABLE IF NOT EXISTS "sessions" (
  "token_hash" text PRIMARY KEY NOT NULL, "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL, "expires_at" timestamp with time zone NOT NULL
);
ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "user_agent" text;
CREATE TABLE IF NOT EXISTS "password_resets" (
  "token_hash" text PRIMARY KEY NOT NULL, "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL, "expires_at" timestamp with time zone NOT NULL
);
CREATE TABLE IF NOT EXISTS "api_cache" ("key" text PRIMARY KEY NOT NULL, "value" jsonb NOT NULL, "fetched_at" timestamp with time zone DEFAULT now() NOT NULL);`);

/** İlk sürümün not ve favori tablolarındaki kayıtları yeni yapıya taşır. */
const MIGRATE = sql.raw(`
DO $$ BEGIN
  IF to_regclass('public.notes') IS NOT NULL THEN
    INSERT INTO journal_notes (workspace, ref, label, body, created_at)
      SELECT n.workspace, 'o:' || o.slug, o.name, n.body, n.created_at FROM notes n JOIN organisms o ON o.id = n.organism_id;
    DROP TABLE notes;
  END IF;
  IF to_regclass('public.favorites') IS NOT NULL THEN
    INSERT INTO journal_favorites (workspace, ref, label, latin, thumb)
      SELECT f.workspace, 'o:' || o.slug, o.name, o.latin, o.thumb FROM favorites f JOIN organisms o ON o.id = f.organism_id ON CONFLICT DO NOTHING;
    DROP TABLE favorites;
  END IF;
END $$;`);

/** Çekirdek arşivi veritabanına yazar; içerik güncellendiyse satırları tazeler. */
export function ensureSeed() {
  seeded ??= db
    .transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(7261)`);
      await tx.execute(DDL);
      await tx.execute(MIGRATE);
      await tx.insert(organisms).values(seed).onConflictDoUpdate({
      target: organisms.slug,
      set: Object.fromEntries(
        (["name", "latin", "group", "habitat", "min", "peak", "max", "signal", "band", "basis", "origin", "purpose", "humanLevel", "humanPath", "humanTitle", "humanText", "affected", "sources", "synth", "recording", "image", "thumb", "imageCredit", "imagePage"] as const).map((k) => [
          k,
          sql.raw(`excluded."${organisms[k].name}"`),
        ]),
      ),
      });
      // Belgesel kataloğu: dosyadan çıkarılan videolar veritabanından da kalkar
      await tx.delete(videos).where(eq(videos.workspace, ""));
      await tx.insert(videos).values(
        videoSeed.map((v) => ({ provider: v.provider as Provider, videoId: v.id, kind: v.kind as "video" | "playlist", classId: v.class, title: v.title, channel: v.channel, lang: v.lang as VideoLang, duration: v.duration, thumb: v.thumb })),
      );
      // Önceden ölçülmüş atlas kayıtları: boş veritabanında atlas dolu açılır
      const measuredAt = new Date(atlasSeed.at);
      const rows = (atlasSeed.rows as Omit<typeof atlas.$inferInsert, "measuredAt">[]).map((r) => ({ ...r, measuredAt }));
      for (let i = 0; i < rows.length; i += 500) await tx.insert(atlas).values(rows.slice(i, i + 500)).onConflictDoNothing();
    })
    .catch((e) => {
      seeded = null;
      throw e;
    });
  return seeded;
}

export function toOrganism({ workspace, createdAt, ...row }: typeof organisms.$inferSelect): Organism {
  void createdAt;
  return { ...row, recording: row.recording ?? null, own: workspace !== null };
}

export async function listOrganisms(workspace: string | null): Promise<Organism[]> {
  await ensureSeed();
  const rows = await db
    .select()
    .from(organisms)
    .where(workspace ? or(isNull(organisms.workspace), eq(organisms.workspace, workspace)) : isNull(organisms.workspace))
    .orderBy(asc(organisms.peak), asc(organisms.id));
  return rows.map(toOrganism);
}

/** Oturum ve misafir çerezlerinin adları. Giriş sayfası ve kimlik uçları bunları kullanır. */
export const SESSION_COOKIE = "tinios-oturum";
export const GUEST_COOKIE = "tinios-misafir";

export type SessionUser = { id: number; name: string; email: string };

/** Hesabın çalışma alanı. İstemci bunu `x-workspace` ile gönderemez; yalnızca oturumdan üretilir. */
export const userWorkspace = (userId: number) => `kullanici-${userId}`;

/** Eski misafir kimliği: tarayıcıda üretilen 16 baytlık hex değer. */
export const guestWorkspaceOf = (v: unknown): string | null =>
  typeof v === "string" && /^[a-f0-9]{16,64}$/i.test(v) ? v.toLowerCase() : null;

export function cookieOf(req: Request, name: string): string | null {
  const raw = req.headers.get("cookie");
  if (!raw) return null;
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

/** Belirtecin veritabanında duran SHA-256 özeti (bkz. src/lib/auth.ts). */
export const tokenHashOf = (token: string) => createHash("sha256").update(token).digest("hex");

/** Oturum belirteci geçerli ve süresi dolmamışsa kullanıcıyı döndürür. */
export async function userByToken(token: string | null | undefined): Promise<SessionUser | null> {
  if (!token || token.length < 32 || token.length > 128) return null;
  await ensureSeed();
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHashOf(token)), gt(sessions.expiresAt, new Date())));
  return row ?? null;
}

/** İstekten oturum sahibi (varsa). */
export const sessionUserOf = (req: Request) => userByToken(cookieOf(req, SESSION_COOKIE));

/**
 * Çalışma alanını çözer: önce oturum (hesap), sonra misafir çerezi + tarayıcının ürettiği
 * misafir kimliği. Hesap kimliği `kullanici-N` biçimini istemci taklit edemez;
 * eski sürümdeki gibi herkesin her alanı okuyup silmesinin önüne geçilir.
 * Misafir verisi tanımı gereği yalnızca o tarayıcıya aittir ve korunmasızdır.
 */
export async function workspaceOf(req: Request): Promise<string | null> {
  const user = await sessionUserOf(req);
  if (user) return userWorkspace(user.id);
  if (cookieOf(req, GUEST_COOKIE) !== "1") return null;
  return guestWorkspaceOf(req.headers.get("x-workspace"));
}

export const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function body(req: Request): Promise<Record<string, unknown>> {
  // Büyük gövdeler bellekte şişirilmeden reddedilir (en büyük meşru gövde: fotoğraflı canlı/favori ~1 MB)
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 2_000_000) return {};
  try {
    const j: unknown = await req.json();
    return j && typeof j === "object" ? (j as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export const validRef = (v: unknown): v is string => typeof v === "string" && /^(o:[a-z0-9-]{1,80}|t:\d{1,12}|l:[\p{L}\s.'-]{2,100})$/u.test(v);
