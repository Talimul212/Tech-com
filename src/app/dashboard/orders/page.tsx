import Link from "next/link";
import { OrderTable, orderInclude } from "@/components/order-table";
import { PageTitle } from "@/components/page-title";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export default async function Orders() {
  const user = await requireUser("/dashboard/orders");
  const list = (where: Prisma.OrderWhereInput) => db.order.findMany({ where, include: orderInclude, orderBy: { createdAt: "desc" }, take: 50 });
  const [bought, sold] = await Promise.all([
    list({ buyerId: user.id }),
    user.role === "BUYER" ? [] : list({ product: { sellerId: user.id } }),
  ]);
  return (
    <>
      <PageTitle title="Orders" />
      <div className="space-y-10">
        {user.role !== "BUYER" && (
          <section>
            <h2 className="mb-4 text-2xl">From your buyers</h2>
            <div className="panel overflow-hidden">{sold.length ? <OrderTable orders={sold} as="seller" /> : <p className="p-6 text-muted">New orders appear here.</p>}</div>
          </section>
        )}
        <section>
          {user.role !== "BUYER" && <h2 className="mb-4 text-2xl">Your purchases</h2>}
          <div className="panel overflow-hidden">
            {bought.length ? <OrderTable orders={bought} as="buyer" /> : (
              <div className="p-6"><p className="text-muted">You have not ordered anything yet.</p><Link href="/products" className="btn btn-primary mt-4">Shop devices</Link></div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
