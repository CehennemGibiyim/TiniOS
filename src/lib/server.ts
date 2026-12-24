import { asc, eq, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { atlas, organisms, videos } from "@/db/schema";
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

export function workspaceOf(req: Request): string | null {
  const w = req.headers.get("x-workspace");
  return w && /^[a-z0-9-]{16,64}$/i.test(w) ? w : null;
}

export const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const j: unknown = await req.json();
    return j && typeof j === "object" ? (j as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export const validRef = (v: unknown): v is string => typeof v === "string" && /^(o:[a-z0-9-]{1,80}|t:\d{1,12}|l:[\p{L}\s.'-]{2,100})$/u.test(v);
