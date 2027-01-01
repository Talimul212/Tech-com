import "server-only";
import { db } from "./db";

/** Cancels an unpaid, unconfirmed order and puts the device back on sale. Safe to call twice. */
export async function cancelOrder(orderId: string) {
  return db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING", paymentStatus: "UNPAID" },
      data: { status: "CANCELLED" },
    });
    if (count === 0) return false;
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, select: { productId: true } });
    await tx.product.updateMany({
      where: { id: order.productId, status: "RESERVED" },
      data: { status: "AVAILABLE" },
    });
    return true;
  });
}
