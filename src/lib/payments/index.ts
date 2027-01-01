import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { Gateway } from "@/generated/prisma/enums";
import { cancelOrder } from "../orders";
import { db } from "../db";
import { siteUrl } from "../site";
import { bkash } from "./bkash";
import { sandbox } from "./http";
import { shurjopay } from "./shurjopay";
import { sslcommerz } from "./sslcommerz";
import type { GatewayAdapter, Log } from "./types";
import { uddoktapay } from "./uddoktapay";

/** To add a gateway: write an adapter, add its name to the Gateway enum, and list it here. */
const adapters: Record<Gateway, GatewayAdapter> = {
  BKASH: bkash, SSLCOMMERZ: sslcommerz, SHURJOPAY: shurjopay, UDDOKTAPAY: uddoktapay,
};
export const GATEWAY_NAMES: Record<Gateway, string> = {
  BKASH: bkash.name, SSLCOMMERZ: sslcommerz.name, SHURJOPAY: shurjopay.name, UDDOKTAPAY: uddoktapay.name,
};
export const sandboxMode = sandbox;
export const HOLD_MINUTES = 30;

export const availableGateways = (amount: number) =>
  Object.values(adapters)
    .filter((g) => g.configured() && amount <= (g.maxAmount ?? Infinity))
    .map(({ id, name, methods, testHelp }) => ({ id, name, methods, testHelp: sandbox ? testHelp : null }));

const PRIVATE = /token|passw|secret|signature|hash|name$|email|phone|msisdn|address|_add\d|card_no|card_number|^ip$|client_ip|sender/i;
function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, v && PRIVATE.test(k) ? "[hidden]" : redact(v)]));
  return typeof value === "string" ? value.split(/(?<=^https?:[^?]*)\?/)[0].slice(0, 500) : value;
}

function recorder(paymentId: string) {
  const events: Prisma.PaymentEventCreateManyInput[] = [];
  const start = Date.now();
  const log: Log = (step, data) => {
    events.push({ paymentId, step, data: (redact(data) ?? {}) as Prisma.InputJsonValue, createdAt: new Date(Math.max(Date.now(), start + events.length)) });
  };
  return { log, save: () => db.paymentEvent.createMany({ data: events }) };
}

/** Opens a payment at the gateway and returns the page to send the buyer to. */
export async function startPayment(orderId: string, gateway: Gateway) {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { product: true, buyer: true } });
  const adapter = adapters[gateway];
  if (!adapter.configured() || order.total > (adapter.maxAmount ?? Infinity)) throw new Error(`${gateway} is not available`);

  const payment = await db.payment.create({ data: { orderId, gateway, amount: order.total, sandbox } });
  const { log, save } = recorder(payment.id);
  try {
    const created = await adapter.create(
      {
        id: payment.id,
        amount: order.total,
        title: order.product.title,
        // Test accounts are shared with other developers, so a visitor's real details are not sent there.
        customer: sandbox
          ? { name: "Test Buyer", email: "buyer@example.com", phone: "01700000000", address: "Dhaka" }
          : { name: order.buyer.name, email: order.buyer.email, phone: order.phone, address: order.address },
        returnUrl: `${siteUrl}/api/payments/${payment.id}/return`,
        notifyUrl: `${siteUrl}/api/payments/${payment.id}/notify`,
      },
      log,
    );
    await db.payment.update({ where: { id: payment.id }, data: { gatewayRef: created.gatewayRef } });
    return created.redirectUrl;
  } catch (e) {
    log("error", { message: e instanceof Error ? e.message : String(e) });
    await db.payment.update({ where: { id: payment.id }, data: { state: "FAILED", note: "The gateway could not be reached." } });
    throw e;
  } finally {
    await save();
  }
}

/**
 * Asks the gateway what happened and applies the answer. This is the only code that marks anything as paid.
 * It is safe to run any number of times, and at the same time from the return page and the webhook.
 */
export async function settlePayment(paymentId: string, params: Record<string, string> = {}, source = "check") {
  const payment = await db.payment.findUnique({ where: { id: paymentId }, include: { order: true } });
  if (!payment) return null;
  if (payment.state === "PAID" || payment.state === "REFUND_DUE") return payment;

  const { log, save } = recorder(payment.id);
  log(`${source} received`, params);
  try {
    const result = await adapters[payment.gateway].verify(
      {
        id: payment.id, amount: payment.amount, gatewayRef: payment.gatewayRef, params,
        mayCapture: payment.order.status === "PENDING" && payment.order.paymentStatus === "UNPAID",
      },
      log,
    );
    if (result.state === "PAID") await applyPaid(payment.id, payment.orderId, result);
    else if (result.state !== "OPEN" || result.gatewayRef)
      await db.payment.updateMany({
        where: { id: payment.id, state: { notIn: ["PAID", "REFUND_DUE"] } },
        data: { ...(result.state === "OPEN" ? {} : { state: result.state }), note: result.note, gatewayRef: result.gatewayRef ?? payment.gatewayRef },
      });
    log("result", { state: result.state });
  } catch (e) {
    // No answer is not a failure: the payment stays open and can be checked again.
    log("error", { message: e instanceof Error ? e.message : String(e) });
    console.error("Payment check failed", payment.id, e);
  } finally {
    await save();
  }
  return db.payment.findUnique({ where: { id: payment.id }, include: { order: true } });
}

async function applyPaid(paymentId: string, orderId: string, result: { trxId?: string; note?: string; gatewayRef?: string }) {
  await db.$transaction(async (tx) => {
    const first = await tx.payment.updateMany({
      where: { id: paymentId, state: { notIn: ["PAID", "REFUND_DUE"] } },
      data: { state: "PAID", trxId: result.trxId, note: result.note ?? null, gatewayRef: result.gatewayRef },
    });
    if (!first.count) return;

    const paid = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING", paymentStatus: "UNPAID" },
      data: { paymentStatus: "PAID", expiresAt: null },
    });
    if (paid.count) return;

    // The hold ran out before the money arrived. Take the device back if nobody else has it.
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
    if (order.status === "CANCELLED" && order.paymentStatus === "UNPAID") {
      const regained = await tx.product.updateMany({ where: { id: order.productId, status: "AVAILABLE" }, data: { status: "RESERVED" } });
      if (regained.count) {
        await tx.order.update({ where: { id: orderId }, data: { status: "PENDING", paymentStatus: "PAID", expiresAt: null } });
        return;
      }
    }
    await tx.payment.update({
      where: { id: paymentId },
      data: { state: "REFUND_DUE", note: order.paymentStatus === "PAID" ? "This order was already paid." : "The device was no longer available." },
    });
  });
}

/** Checks every open attempt with its gateway. Returns true if the order turned out to be paid. */
export async function settleOpenPayments(orderId: string) {
  const open = await db.payment.findMany({ where: { orderId, state: "INITIATED" }, select: { id: true } });
  for (const p of open) await settlePayment(p.id);
  const order = await db.order.findUnique({ where: { id: orderId }, select: { paymentStatus: true } });
  return order?.paymentStatus === "PAID";
}

let lastSweep = 0;
/** Puts devices back on sale when the buyer never paid. Runs after page responses, at most once a minute. */
export async function releaseExpiredOrders() {
  if (Date.now() - lastSweep < 60_000) return;
  lastSweep = Date.now();
  const expired = await db.order.findMany({
    where: { status: "PENDING", paymentStatus: "UNPAID", paymentMethod: "ONLINE", expiresAt: { lt: new Date() } },
    select: { id: true }, take: 5,
  });
  for (const o of expired) if (!(await settleOpenPayments(o.id))) await cancelOrder(o.id);
}
