"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { orderStatus, taka } from "@/lib/format";
import type { Activity } from "@/lib/sales";
import { OrderTable, type OrderRow } from "./order-table";
import { WeekChart } from "./week-chart";

const PERIODS = [
  { name: "30 days", bars: 10, size: 3 },
  { name: "13 weeks", bars: 13, size: 7 },
  { name: "6 months", bars: 6, size: 30 },
];
const STAGES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"] as const;
const STAGE_NAMES = { PENDING: "To confirm", CONFIRMED: "To send", SHIPPED: "On the way", DELIVERED: "Delivered" };
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Runs from the number on screen to the new one. */
function Counting({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  useEffect(() => {
    const from = current.current;
    const time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 600;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, now - start) / time);
      current.current = Math.round(from + (value - from) * (1 - (1 - t) ** 3));
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <><span aria-hidden className="tabular-nums">{taka(shown)}</span><span className="sr-only">{taka(value)}</span></>;
}

type Listing = { slug: string; title: string; image: string; price: number };
type Props = {
  today: string; orders: Activity[]; latest: OrderRow[]; as: "seller" | "viewer";
  stages: Partial<Record<OrderRow["status"], number>>; onSale: { count: number; worth: number; oldest: Listing[] };
};

export function SalesBoard({ today, orders, latest, as, stages, onSale }: Props) {
  const [period, setPeriod] = useState(PERIODS[1]);
  const [stage, setStage] = useState<(typeof STAGES)[number] | null>(null);
  const date = (ago: number) => new Date(Date.parse(today) - ago * 86_400_000);
  const label = (ago: number) => date(ago).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

  const length = period.bars * period.size;
  const bars = Array.from({ length: period.bars }, (_, i) => ({ label: label(length - 1 - i * period.size), total: 0, count: 0 }));
  const categories = new Map<string, number>();
  let sold = 0, before = 0, count = 0;
  for (const o of orders) {
    if (o.delivered === null) continue;
    if (o.delivered < length) {
      const bar = bars[period.bars - 1 - Math.floor(o.delivered / period.size)];
      bar.total += o.total;
      bar.count += 1;
      sold += o.total;
      count += 1;
      categories.set(o.category, (categories.get(o.category) ?? 0) + o.total);
    } else if (o.delivered < length * 2) before += o.total;
  }
  const change = before ? Math.round(((sold - before) / before) * 100) : null;
  const ranked = [...categories].sort((a, b) => b[1] - a[1]);

  // Calendar of orders placed: 13 columns of weeks, the last one holding today.
  const weekday = date(0).getUTCDay();
  const perDay = new Map<number, number>();
  const perWeekday = Array<number>(7).fill(0);
  for (const o of orders) {
    if (o.placed > 84 + weekday) continue;
    perDay.set(o.placed, (perDay.get(o.placed) ?? 0) + 1);
    perWeekday[date(o.placed).getUTCDay()] += 1;
  }
  const busiest = Math.max(...perWeekday);
  const peak = Math.max(1, ...perDay.values());
  const biggest = latest.filter((o) => o.status === "DELIVERED").sort((a, b) => b.total - a.total)[0];
  const rows = stage ? latest.filter((o) => o.status === stage) : latest.slice(0, 6);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-6">
      <div className="rise lg:col-span-4">
        <WeekChart bold title="Sold and delivered" weeks={bars} unit={period.size === 3 ? "3 days from" : period.size === 7 ? "Week of" : "30 days from"}>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-display text-5xl font-light tracking-tight sm:text-7xl"><Counting value={sold} /></p>
              <p className="mt-3 flex items-center gap-1.5">
                {change !== null && (change < 0 ? <ArrowDownRight aria-hidden className="size-5" /> : <ArrowUpRight aria-hidden className="size-5" />)}
                {plural(count, "device")}{change === null ? "" : `, ${Math.abs(change)}% ${change < 0 ? "less" : "more"} than the ${period.name} before`}
              </p>
            </div>
            <div role="group" aria-label="Period" className="flex rounded-full bg-on-accent/12 p-1">
              {PERIODS.map((p) => (
                <button key={p.name} type="button" aria-pressed={p === period} onClick={() => setPeriod(p)}
                  className="min-h-10 rounded-full px-4 text-sm font-medium transition-colors hover:bg-on-accent/12 aria-pressed:bg-on-accent aria-pressed:text-white">{p.name}</button>
              ))}
            </div>
          </div>
        </WeekChart>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-1">
        <section className="rise group rounded-[1.75rem] bg-slab p-6 text-white" style={{ animationDelay: "60ms" }}>
          <h2 className="text-lg tracking-normal text-white/75">On sale now</h2>
          <p className="mt-2 font-display text-4xl font-light tracking-tight">{taka(onSale.worth)}</p>
          <p className="mt-1 text-sm text-white/75">{plural(onSale.count, "device")}. Waiting longest:</p>
          <ul className="mt-5 flex pl-3">
            {onSale.oldest.map((p, i) => (
              <li key={p.slug} className="-ml-3 transition-[margin] duration-500 ease-out group-hover:not-first:ml-1">
                <Link href={`/products/${p.slug}`} title={`${p.title}, ${taka(p.price)}`} className={`block transition-transform duration-500 ease-out group-hover:rotate-0 hover:-translate-y-2 ${["-rotate-6", "rotate-3", "-rotate-3", "rotate-6"][i]}`}>
                  <Image src={p.image} alt={p.title} width={144} height={176} className="h-20 w-16 rounded-xl object-cover ring-2 ring-slab" />
                </Link>
              </li>
            ))}
          </ul>
          {!onSale.count && <Link href="/dashboard/listings/new" className="btn btn-accent btn-sm mt-2">List a device</Link>}
        </section>

        <section className="panel rise p-6" style={{ animationDelay: "120ms" }}>
          <h2 className="text-lg tracking-normal">What sold</h2>
          <ul className="mt-4 space-y-3">
            {ranked.slice(0, 5).map(([name, total]) => (
              <li key={name} className="text-sm">
                <span className="flex justify-between gap-3"><span>{name}</span><span className="tabular-nums">{taka(total)}</span></span>
                <span aria-hidden className="mt-1.5 block h-2 rounded-full bg-bg"><span className="block h-full rounded-full bg-chart transition-[width] duration-500 ease-out" style={{ width: `${(total / ranked[0][1]) * 100}%` }} /></span>
              </li>
            ))}
            {!ranked.length && <li className="text-muted">Nothing delivered in this period.</li>}
          </ul>
        </section>
      </div>

      <section className="panel rise overflow-hidden lg:col-span-4" style={{ animationDelay: "180ms" }}>
        <h2 className="px-5 pt-6 text-2xl">Orders</h2>
        <div role="group" aria-label="Show orders by stage" className="mx-5 mt-4 mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STAGES.map((s) => (
            <button key={s} type="button" aria-pressed={stage === s} onClick={() => setStage(stage === s ? null : s)}
              className="rounded-2xl bg-bg p-4 text-left transition-colors hover:bg-ink/15 aria-pressed:bg-accent aria-pressed:text-on-accent">
              <span className="block font-display text-3xl font-light">{stages[s] ?? 0}</span><span className="text-sm">{STAGE_NAMES[s]}</span>
            </button>
          ))}
        </div>
        {rows.length ? <OrderTable orders={rows} as={as} /> : <p className="px-5 py-8 text-muted">{stage ? "No recent orders at this stage." : "New orders appear here."}</p>}
        <p className="border-t border-line px-5 py-4"><Link href="/dashboard/orders" className="font-medium underline underline-offset-4">All orders</Link></p>
      </section>

      <div className="flex flex-col gap-4 lg:col-span-2">
      <section className="panel rise p-6" style={{ animationDelay: "240ms" }}>
        <h2 className="text-2xl">When orders arrive</h2>
        <p className="mt-2 text-muted">{busiest ? `${DAYS.filter((_, i) => perWeekday[i] === busiest).slice(0, 2).join(" and ")} bring the most over 13 weeks.` : "No orders in the last 13 weeks."}</p>
        <div className="mt-5 grid grid-cols-[auto_repeat(13,minmax(0,1fr))] gap-1 text-xs text-muted">
          {DAYS.map((d, row) => [
            <span key={d} className="self-center pr-1.5">{d}</span>,
            ...Array.from({ length: 13 }, (_, col) => {
              const ago = (12 - col) * 7 + weekday - row;
              if (ago < 0) return <span key={`${d}${col}`} />;
              const n = perDay.get(ago) ?? 0;
              return <span key={`${d}${col}`} title={`${label(ago)}: ${plural(n, "order")}`} className="aspect-square rounded-[30%] bg-bg transition-transform hover:scale-125"
                style={n ? { background: `color-mix(in oklab, var(--chart) ${40 + (60 * n) / peak}%, transparent)` } : undefined} />;
            }),
          ])}
        </div>
        <div aria-hidden className="mt-2 flex justify-between pl-9 text-xs text-muted"><span>{label(84 + weekday)}</span><span>Today</span></div>
        <p className="sr-only">{DAYS.map((d, i) => `${d}: ${plural(perWeekday[i], "order")}`).join(", ")}</p>
      </section>
      {biggest && (
        <PhotoCard order={biggest} className="min-h-72 flex-1">
          <span className="relative text-white/85">Biggest recent sale</span>
          <span className="relative mt-1 font-display text-4xl font-light tracking-tight">{taka(biggest.total)}</span>
          <span className="relative mt-1">{biggest.product.title}</span>
        </PhotoCard>
      )}
      </div>
    </div>
  );
}

const PhotoCard = ({ order, className, children }: { order: OrderRow; className: string; children: React.ReactNode }) => (
  <Link href={`/dashboard/orders/${order.id}`} className={`rise group relative flex flex-col justify-end overflow-hidden rounded-[1.75rem] bg-night p-6 text-white ${className}`}>
    <Image src={order.product.image} alt="" fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
    <span className="absolute inset-0 bg-linear-to-t from-night via-night/60 to-transparent" />
    {children}
  </Link>
);

/** The buyer's open order as a large picture with its progress. */
export function ParcelCard({ order }: { order: OrderRow }) {
  const at = STAGES.indexOf(order.status as (typeof STAGES)[number]);
  return (
    <PhotoCard order={order} className="min-h-90 sm:p-8">
      <span className="relative text-white/85">{orderStatus(order)}</span>
      <span className="relative mt-1 font-display text-4xl font-light tracking-tight sm:text-5xl">{order.product.title}</span>
      <span className="relative mt-6 grid grid-cols-4 gap-2 text-sm">
        {["Ordered", "Confirmed", "On the way", "Delivered"].map((s, i) => <span key={s} className={i <= at ? "" : "text-white/65"}><span className={`mb-2 block h-1.5 rounded-full ${i <= at ? "bg-accent" : "bg-white/30"}`} />{s}</span>)}
      </span>
    </PhotoCard>
  );
}
