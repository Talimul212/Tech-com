import { PageTitle } from "@/components/page-title";
import { WeekChart } from "@/components/week-chart";
import { db } from "@/lib/db";
import { taka } from "@/lib/format";
import { weeklySales } from "@/lib/sales";
import { requireRole } from "@/lib/session";

export default async function Sales() {
  const user = await requireRole("SELLER", "ADMIN");
  const seller = { product: { sellerId: user.id } };
  const [weeks, delivered, open, onSale] = await Promise.all([
    weeklySales(seller),
    db.order.findMany({ where: { ...seller, status: "DELIVERED" }, select: { total: true, updatedAt: true }, orderBy: { updatedAt: "desc" } }),
    db.order.aggregate({ where: { ...seller, status: { in: ["PENDING", "CONFIRMED", "SHIPPED"] } }, _sum: { total: true }, _count: true }),
    db.product.aggregate({ where: { sellerId: user.id, status: "AVAILABLE" }, _sum: { price: true }, _count: true }),
  ]);
  const months = new Map<string, { count: number; total: number }>();
  for (const o of delivered) {
    const key = o.updatedAt.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Dhaka" });
    const m = months.get(key) ?? { count: 0, total: 0 };
    months.set(key, { count: m.count + 1, total: m.total + o.total });
  }
  const rows = [
    ["Sold and delivered", delivered.length, delivered.reduce((n, o) => n + o.total, 0)],
    ["Orders in progress", open._count, open._sum.total ?? 0],
    ["On sale now", onSale._count, onSale._sum.price ?? 0],
  ] as const;
  return (
    <>
      <PageTitle title="Sales" />
      <WeekChart title="Delivered sales, last 12 weeks" weeks={weeks} />
      <dl className="panel mt-4 divide-y divide-line sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {rows.map(([label, count, total]) => (
          <div key={label} className="p-5">
            <dt className="text-muted">{label}</dt>
            <dd className="mt-1 font-display text-3xl tracking-tight">{taka(total)}</dd>
            <dd className="text-sm text-muted">{count} {count === 1 ? "device" : "devices"}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-10 text-2xl">By month</h2>
      {months.size ? (
        <div className="panel mt-4 overflow-x-auto">
          <table className="table">
            <thead><tr><th>Month</th><th className="text-right">Devices</th><th className="text-right">Earned</th></tr></thead>
            <tbody>{[...months].map(([month, m]) => <tr key={month}><td>{month}</td><td className="text-right tabular-nums">{m.count}</td><td className="text-right font-semibold tabular-nums">{taka(m.total)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="panel mt-4 p-6 text-muted">Delivered orders are added up here.</p>}
    </>
  );
}
