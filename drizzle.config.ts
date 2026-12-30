import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// On Vercel the settings come from the project, so there is no file to load.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./db/migrations",
  // Migrations use the direct connection, not the pooled one.
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? "" },
});
