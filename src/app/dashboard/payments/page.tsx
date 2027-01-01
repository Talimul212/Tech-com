import Link from "next/link";
import { checkPayment } from "@/actions/shop";
import { ActionButton } from "@/components/form";
import { PageTitle } from "@/components/page-title";
import { db } from "@/lib/db";
import { dateTime, PAYMENT_STATE, taka } from "@/lib/format";
import { GATEWAY_NAMES } from "@/lib/payments";
import { requireRole } from "@/lib/session";

export default async function Payments() {
  await requireRole("ADMIN");
  const payments = await db.payment.findMany({
    orderBy: { createdAt: "desc" }, take: 50,
    include: { events: { orderBy: { createdAt: "asc" } }, order: { select: { id: true, product: { select: { title: true } } } } },
  });
  return (
    <>
      <PageTitle title="Payments" text="Open a payment to see each message between this site and the gateway. Secrets and personal details are hidden." />
      {payments.length ? (
        <ul className="space-y-3">
          {payments.map((p) => (
            <li key={p.id} className="panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{GATEWAY_NAMES[p.gateway]}, {taka(p.amount)}: <span className={p.state === "REFUND_DUE" ? "text-danger" : ""}>{PAYMENT_STATE[p.state].toLowerCase()}</span>{p.sandbox ? " (test)" : ""}</p>
                  <p className="text-sm text-muted">
                    <Link href={`/dashboard/orders/${p.order.id}`} className="underline hover:text-ink">{p.order.product.title}</Link>, {dateTime(p.createdAt)}{p.trxId ? `. Transaction ${p.trxId}` : ""}
                  </p>
                  {p.note && <p className="mt-1 text-sm text-danger">{p.note}</p>}
                </div>
                {p.state !== "PAID" && p.state !== "REFUND_DUE" && <ActionButton action={checkPayment.bind(null, p.id)}>Check again</ActionButton>}
              </div>
              <details className="mt-3">
                <summary className="text-sm font-semibold text-brand">{p.events.length} messages</summary>
                <ol className="mt-3 space-y-3">
                  {p.events.map((e, i) => (
                    <li key={e.id}>
                      <p className="text-sm font-semibold">{i + 1}. {e.step}</p>
                      <pre className="mt-1 max-h-72 overflow-auto rounded-lg bg-bg p-3 text-xs">{JSON.stringify(e.data, null, 2)}</pre>
                    </li>
                  ))}
                </ol>
              </details>
            </li>
          ))}
        </ul>
      ) : <p className="panel p-6 text-muted">No online payments yet.</p>}
    </>
  );
}
