import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Vercel runs many copies of the site at once, and Supabase's free plan accepts 200 connections in total.
 * So each copy opens at most two there, and lets go of them before it is paused.
 */
function connect() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DATABASE_POOL_MAX) || (process.env.VERCEL ? 2 : 5),
    idleTimeoutMillis: process.env.VERCEL ? 5_000 : 30_000,
  });
  // Without a listener, a dropped idle connection would stop the whole process.
  pool.on("error", (error) => console.error("Idle database connection lost:", error.message));
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

// Kept in production too: pages and route handlers are separate bundles and would each open a pool.
export const db = (globalForPrisma.prisma ??= connect());
