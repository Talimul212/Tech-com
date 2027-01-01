import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { advanceOrder, cancelMyOrder, checkPayment, payOrder, reviewSeller } from "@/actions/shop";
import { ActionButton, ActionForm, Field } from "@/components/form";
import { PayOptions } from "@/components/pay-options";
import { db } from "@/lib/db";
import { ADVANCE, dateTime, orderStatus, PAYMENT_STATE, taka } from "@/lib/format";
import { availableGateways, GATEWAY_NAMES, sandboxMode } from "@/lib/payments";
import { requireUser } from "@/lib/session";

const STEPS = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"] as const;
const STEP_LABEL = { PENDING: "Ordered", CONFIRMED: "Confirmed", SHIPPED: "On the way", DELIVERED: "Delivered" };

const MESSAGES: Record<string, { text: string; good?: boolean }> = {
  paid: { text: "Payment received. The seller will confirm your order.", good: true },
  failed: { text: "The payment did not go through. You were not charged for this order. Try again or choose another method." },
  cancelled: { text: "You cancelled the payment. The device is still held for you, so you can try again." },
  initiated: { text: "The gateway has not confirmed your payment yet. If you paid, press “Check again” in a minute." },
  refund_due: { text: "Your payment arrived, but this order could not use it. You are due a refund; contact us with the transaction number." },
};

export default async function OrderPage({ params, searchParams }: PageProps<"/dashboard/orders/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/orders/${encodeURIComponent(id)}`);
  const query = await searchParams;
  const order = await db.order.findFirst({
    where: { id, ...(user.role === "ADMIN" ? {} : { OR: [{ buyerId: user.id }, { product: { sellerId: user.id } }] }) },
    include: {
      product: { include: { seller: { select: { name: true } } } },
      buyer: { select: { name: true } },
      payments: { orderBy: { createdAt: "desc" } },
      review: true,
    },
  });
  if (!order) notFound();

  const buying = order.buyerId === user.id;
  const selling = order.product.sellerId === user.id;
  const payable = order.paymentMethod === "ONLINE" && order.paymentStatus === "UNPAID" && order.status === "PENDING";
  const at = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  // The address bar can be edited, so the message follows the stored state and the query only asks for it.
  const latest = order.payments[0]?.state.toLowerCase();
  const message = query.payment && buying
    ? MESSAGES[order.paymentStatus === "PAID" && latest !== "refund_due" ? "paid" : (latest ?? "failed")]
    : query.placed && at === 0 && !payable ? { text: "Order placed. The seller will confirm it.", good: true } : undefined;

  return (
    <div className="max-w-3xl">
      <Link href="/dashboard/orders" className="text-sm text-muted hover:text-ink">Back to orders</Link>
      <h1 className="mt-3 text-5xl">{orderStatus(order)}</h1>
      {message && (
        <p role="status" className={`mt-5 rounded-xl p-4 font-medium ${message.good ? "bg-tag text-tag-ink" : "border border-danger text-danger"}`}>{message.text}</p>
      )}
      {at >= 0 && (
        <ol className="mt-6 grid grid-cols-4 gap-2 text-sm">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === at ? "step" : undefined} className={`border-t-2 pt-3 ${i <= at ? "border-accent font-medium" : "border-line text-muted"}`}>{STEP_LABEL[s]}</li>
          ))}
        </ol>
      )}

      <section className="panel mt-8 grid grid-cols-[6rem_1fr] gap-5 p-5 sm:grid-cols-[10rem_1fr]">
        <Image src={order.product.image} alt="" width={320} height={240} className="aspect-4/3 w-full rounded-lg object-cover" />
        <div>
          <h2 className="text-2xl"><Link href={`/products/${order.product.slug}`} className="hover:text-brand">{order.product.title}</Link></h2>
          <p className="mt-1 text-lg font-medium">{taka(order.total)}</p>
          <p className="mt-1 text-sm text-muted">
            {order.paymentMethod === "COD" ? "Cash on delivery" : "Online payment"}, {order.paymentStatus === "PAID" ? "paid" : "not paid"}. Ordered {dateTime(order.createdAt)}.
          </p>
          <p className="mt-3 text-sm">{selling ? `Buyer: ${order.buyer.name}` : `Seller: ${order.product.seller.name}`}</p>
          {order.status !== "CANCELLED" && <p className="mt-1 text-sm text-muted">Deliver to: {order.address}, {order.phone}</p>}
        </div>
      </section>

      <div className="mt-4 flex flex-wrap gap-2">
        {selling && !payable && ADVANCE[order.status] && <ActionButton action={advanceOrder.bind(null, order.id)} className="btn btn-primary">{ADVANCE[order.status]}</ActionButton>}
        {(buying || selling) && order.status === "PENDING" && order.paymentStatus === "UNPAID" && (
          <ActionButton action={cancelMyOrder.bind(null, order.id)} confirm="Cancel this order?" className="btn btn-quiet">Cancel order</ActionButton>
        )}
      </div>

      {buying && payable && (
        <section className="mt-10">
          <h2 className="text-2xl">Pay {taka(order.total)}</h2>
          {order.expiresAt && <p className="mt-1 mb-5 text-muted">The device is held for you until {dateTime(order.expiresAt)}.</p>}
          <ActionForm action={payOrder} submit="Continue to payment">
            <input type="hidden" name="orderId" value={order.id} />
            <PayOptions gateways={availableGateways(order.total)} testMode={sandboxMode} />
          </ActionForm>
        </section>
      )}

      {order.payments.length > 0 && !selling && (
        <section className="mt-10">
          <h2 className="text-2xl">Payment attempts</h2>
          <ul className="panel mt-4 divide-y divide-line">
            {order.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">{GATEWAY_NAMES[p.gateway]}: {PAYMENT_STATE[p.state].toLowerCase()}{p.sandbox ? " (test)" : ""}</p>
                  <p className="text-sm text-muted">{dateTime(p.createdAt)}{p.trxId ? `. Transaction ${p.trxId}` : ""}{p.note ? `. ${p.note}` : ""}</p>
                </div>
                {p.state === "INITIATED" && <ActionButton action={checkPayment.bind(null, p.id)}>Check again</ActionButton>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {buying && order.status === "DELIVERED" && (
        <section className="mt-10">
          <h2 className="text-2xl">{order.review ? "Your review" : `How was ${order.product.seller.name}?`}</h2>
          <div className="mt-4">
            <ActionForm action={reviewSeller} submit={order.review ? "Update review" : "Send review"}>
              <input type="hidden" name="orderId" value={order.id} />
              <Field name="rating" label="Rating" defaultValue={order.review?.rating} options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} of 5` }))} />
              <Field name="text" label="What should other buyers know?" multiline defaultValue={order.review?.text} />
            </ActionForm>
          </div>
        </section>
      )}
    </div>
  );
}
