import Image from "next/image";
import Link from "next/link";
import { advanceOrder } from "@/actions/shop";
import type { Prisma } from "@/generated/prisma/client";
import { ADVANCE, orderStatus, shortDate, taka } from "@/lib/format";
import { ActionButton } from "./form";

export const orderInclude = {
  product: { select: { title: true, image: true, sellerId: true, seller: { select: { name: true } } } },
  buyer: { select: { name: true } },
} satisfies Prisma.OrderInclude;
export type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

const TONE: Record<OrderRow["status"], string> = {
  PENDING: "bg-accent", CONFIRMED: "bg-accent", SHIPPED: "bg-accent", DELIVERED: "bg-[#1f9d78]", CANCELLED: "bg-muted",
};

/** `as` decides whose name is shown and which action is offered. */
export function OrderTable({ orders, as }: { orders: OrderRow[]; as: "buyer" | "seller" | "viewer" }) {
  return (
    <ul className="divide-y divide-line">
      {orders.map((o) => {
        const unpaid = o.paymentMethod === "ONLINE" && o.paymentStatus === "UNPAID" && o.status === "PENDING";
        const next = ADVANCE[o.status];
        return (
          <li key={o.id} className="relative grid grid-cols-[3.5rem_1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-4 transition-colors hover:bg-bg/60 md:grid-cols-[3.5rem_minmax(0,1.6fr)_7rem_minmax(0,1fr)_9.5rem]">
            <Image src={o.product.image} alt="" width={112} height={112} className="size-14 rounded-xl object-cover" />
            <div className="min-w-0">
              <h3><Link href={`/dashboard/orders/${o.id}`} className="block truncate after:absolute after:inset-0">{o.product.title}</Link></h3>
              <p className="truncate text-sm text-muted">{as === "buyer" ? `From ${o.product.seller.name}` : `To ${o.buyer.name}`}, {shortDate(o.createdAt)}</p>
            </div>
            <p className="text-right font-medium tabular-nums md:text-left">{taka(o.total)}</p>
            <p className="col-span-2 col-start-2 flex items-center gap-2 text-sm md:col-span-1 md:col-start-auto"><span aria-hidden className={`size-2 shrink-0 rounded-full ${TONE[o.status]}`} />{orderStatus(o)}</p>
            <div className="relative col-span-2 col-start-2 md:col-span-1 md:col-start-auto md:justify-self-end">
              {as === "seller" && !unpaid && next && <ActionButton action={advanceOrder.bind(null, o.id)} className="btn btn-primary btn-sm">{next}</ActionButton>}
              {as === "buyer" && unpaid && <Link href={`/dashboard/orders/${o.id}`} className="btn btn-accent btn-sm">Pay now</Link>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
