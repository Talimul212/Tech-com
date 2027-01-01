import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Migrations need a session connection. Supabase's transaction pooler (port 6543) cannot run them.
  // `prisma generate` runs without a database, so a missing URL is allowed here.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || "" },
});
