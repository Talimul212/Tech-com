import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/** Fixed-window limit in one atomic statement. Returns false when the caller is over the limit. */
export async function allow(action: string, who: string, max: number, windowMs: number) {
  const key = `app:${action}:${who}`;
  const now = BigInt(Date.now());
  const cutoff = now - BigInt(windowMs);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("id", "key", "count", "lastRequest")
    VALUES (${crypto.randomUUID()}, ${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."lastRequest" < ${cutoff} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "lastRequest" = CASE WHEN "RateLimit"."lastRequest" < ${cutoff} THEN ${now} ELSE "RateLimit"."lastRequest" END
    RETURNING "count"`;
  return rows[0].count <= max;
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}
