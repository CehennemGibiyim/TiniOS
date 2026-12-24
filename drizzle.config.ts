import { defineConfig } from "drizzle-kit";

// Kimlik bilgileri koda yazılmaz; DATABASE_URL ortam değişkeninden okunur.
// Yerel varsayılan yalnızca geliştirme kolaylığı içindir, üretimde DATABASE_URL zorunludur.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/app_db",
  },
});
