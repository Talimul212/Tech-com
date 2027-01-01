import Link from "next/link";
import { OrderTable, orderInclude } from "@/components/order-table";
import { PageTitle } from "@/components/page-title";
import { ProductGrid } from "@/components/product-card";
import { ParcelCard, SalesBoard } from "@/components/sales-board";
import { db } from "@/lib/db";
import { taka } from "@/lib/format";
import { listCards } from "@/lib/products";
import { orderActivity } from "@/lib/sales";
import { requireUser } from "@/lib/session";

const OPEN = ["PENDING", "CONFIRMED", "SHIPPED"] as const;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const Figure = ({ label, value, note, href }: { label: string; value: string; note?: string; href: string }) => (
  <Link href={href} className="panel block p-6 transition-colors hover:bg-ink hover:text-on-ink">
    <span className="block opacity-70">{label}</span>
    <span className="mt-3 block font-display text-4xl tracking-tight">{value}</span>
    {note && <span className="mt-1 block text-sm opacity-70">{note}</span>}
  </Link>
);

export default async function Overview() {
  const user = await requireUser();
  const first = user.name.split(" ")[0];

  if (user.role === "BUYER") {
    const [open, done, saved, recent, picks] = await Promise.all([
      db.order.count({ where: { buyerId: user.id, status: { in: [...OPEN] } } }),
      db.order.aggregate({ where: { buyerId: user.id, status: "DELIVERED" }, _count: true, _sum: { total: true } }),
      db.savedItem.count({ where: { userId: user.id } }),
      db.order.findMany({ where: { buyerId: user.id }, include: orderInclude, orderBy: { createdAt: "desc" }, take: 5 }),
      listCards({}, 4),
    ]);
    const parcel = recent.find((o) => OPEN.some((s) => s === o.status));
    return (
      <>
        <PageTitle title={`Hello, ${first}`} />
        <div className={parcel ? "grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]" : ""}>
          {parcel && <ParcelCard order={parcel} />}
          <div className={`grid gap-4 sm:grid-cols-3 ${parcel ? "lg:grid-cols-1" : ""}`}>
          <Figure label="On the way to you" value={String(open)} href="/dashboard/orders" />
          <Figure label="Bought so far" value={taka(done._sum.total ?? 0)} note={plural(done._count, "device")} href="/dashboard/orders" />
          <Figure label="Saved" value={String(saved)} href="/dashboard/saved" />
          </div>
        </div>
        <section className="panel mt-4 overflow-hidden">
          <h2 className="px-5 pt-6 pb-3 text-2xl">Recent orders</h2>
          {recent.length ? <OrderTable orders={recent} as="buyer" /> : <div className="px-5 pb-6"><p className="text-muted">You have not ordered anything yet.</p><Link href="/products" className="btn btn-primary mt-4">Shop devices</Link></div>}
        </section>
        <section className="mt-12"><h2 className="mb-6 text-3xl">Just listed</h2><ProductGrid products={picks} narrow /></section>
      </>
    );
  }

  const admin = user.role === "ADMIN";
  const scope = admin ? {} : { product: { sellerId: user.id } };
  const selling = { status: "AVAILABLE" as const, ...(admin ? {} : { sellerId: user.id }) };
  const [activity, stages, onSale, oldest, latest, reports, refunds] = await Promise.all([
    orderActivity(scope),
    db.order.groupBy({ by: ["status"], where: scope, _count: true }),
    db.product.aggregate({ where: selling, _count: true, _sum: { price: true } }),
    db.product.findMany({ where: selling, orderBy: { createdAt: "asc" }, take: 4, select: { slug: true, title: true, image: true, price: true } }),
    db.order.findMany({ where: scope, include: orderInclude, orderBy: { createdAt: "desc" }, take: 30 }),
    admin ? db.report.count() : 0,
    admin ? db.payment.count({ where: { state: "REFUND_DUE" } }) : 0,
  ]);

  return (
    <>
      <PageTitle title={`Hello, ${first}`} text={admin ? "Everything happening across the shop." : undefined}>
        <Link href="/dashboard/listings/new" className="btn btn-primary">List a device</Link>
      </PageTitle>
      {admin && (reports > 0 || refunds > 0) && (
        <div className="panel mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
          <p className="font-medium">Needs your attention</p>
          {reports > 0 && <Link className="underline" href="/dashboard/reports">{plural(reports, "reported listing")}</Link>}
          {refunds > 0 && <Link className="underline" href="/dashboard/payments">{plural(refunds, "refund")} due</Link>}
        </div>
      )}
      <SalesBoard
        {...activity} latest={latest} as={admin ? "viewer" : "seller"}
        stages={Object.fromEntries(stages.map((s) => [s.status, s._count]))}
        onSale={{ count: onSale._count, worth: onSale._sum.price ?? 0, oldest }}
      />
    </>
  );
}
