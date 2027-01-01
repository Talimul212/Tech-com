import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";

const DAY = 86_400_000;
const label = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" });

/** Delivered sales for the last 12 weeks, oldest first. The last bar ends today. */
export async function weeklySales(where: Prisma.OrderWhereInput) {
  const start = Date.now() - 84 * DAY;
  const orders = await db.order.findMany({
    where: { ...where, status: "DELIVERED", updatedAt: { gte: new Date(start) } },
    select: { total: true, updatedAt: true },
  });
  const weeks = Array.from({ length: 12 }, (_, i) => ({ label: label(new Date(start + (i * 7 + 1) * DAY)), total: 0, count: 0 }));
  for (const o of orders) {
    const w = weeks[Math.min(11, Math.floor((o.updatedAt.getTime() - start) / (7 * DAY)))];
    w.total += o.total;
    w.count += 1;
  }
  return weeks;
}

export type Activity = { total: number; category: string; placed: number; delivered: number | null };

/** One small row per order of the last year. Ages are whole days before today in Dhaka. */
export async function orderActivity(where: Prisma.OrderWhereInput): Promise<{ today: string; orders: Activity[] }> {
  const day = (d: Date) => Math.floor((d.getTime() + 6 * 3_600_000) / DAY);
  const today = day(new Date());
  const orders = await db.order.findMany({
    where: { ...where, status: { not: "CANCELLED" }, createdAt: { gte: new Date(Date.now() - 365 * DAY) } },
    select: { total: true, status: true, createdAt: true, updatedAt: true, product: { select: { category: { select: { name: true } } } } },
  });
  return {
    today: new Date(today * DAY).toISOString(),
    orders: orders.map((o) => ({
      total: o.total, category: o.product.category.name, placed: today - day(o.createdAt),
      delivered: o.status === "DELIVERED" ? today - day(o.updatedAt) : null,
    })),
  };
}
