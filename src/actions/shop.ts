"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { cancelOrder } from "@/lib/orders";
import { allow, clientIp } from "@/lib/rate-limit";
import { requireRole, requireUser } from "@/lib/session";
import { saveImage } from "@/lib/storage";
import { availableGateways, HOLD_MINUTES, settleOpenPayments, settlePayment, startPayment } from "@/lib/payments";

export type State = { ok?: string; error?: string; fields?: Record<string, string[] | undefined> } | null;

const HOUR = 3_600_000;
const invalid = (e: z.ZodError): State => ({
  error: "Check the highlighted fields.",
  fields: z.flattenError(e).fieldErrors as Record<string, string[]>,
});
const id = z.string().min(1).max(40);

// ---------------------------------------------------------------- contact

const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.email("Enter a valid email.").max(200),
  message: z.string().trim().min(10, "Write at least 10 characters.").max(2000),
});

export async function sendMessage(_: State, form: FormData): Promise<State> {
  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  if (!(await allow("contact", await clientIp(), 5, HOUR))) return { error: "Too many messages. Try again in an hour." };
  await db.contactMessage.create({ data: parsed.data });
  return { ok: "Message sent. We reply by email." };
}

// ---------------------------------------------------------------- orders

const gatewayId = z.enum(["BKASH", "SSLCOMMERZ", "SHURJOPAY", "UDDOKTAPAY"]);

const orderSchema = z.object({
  productId: id,
  phone: z.string().trim().regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a Bangladeshi mobile number, like 01712345678."),
  address: z.string().trim().min(10, "Enter your full delivery address.").max(300),
  payWith: z.union([z.literal("COD"), gatewayId]),
  /** The price the buyer saw. Only compared, never charged. */
  seenPrice: z.coerce.number().int(),
});

export async function placeOrder(_: State, form: FormData): Promise<State> {
  const user = await requireUser("/products");
  const parsed = orderSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { productId, payWith, seenPrice, ...details } = parsed.data;
  if (!(await allow("order", user.id, 10, HOUR))) return { error: "Too many orders. Try again in an hour." };

  const result = await db.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: productId }, include: { seller: true } });
    if (!product || product.seller.suspended) return "This listing is no longer available.";
    if (product.sellerId === user.id) return "You cannot buy your own listing.";
    if (product.price !== seenPrice) return "The seller changed the price. Reload the page to see it.";
    if (payWith !== "COD" && !availableGateways(product.price).some((g) => g.id === payWith))
      return "This payment method is not available. Choose another one.";
    // Only one buyer can move a device from AVAILABLE to RESERVED, even if two click at once.
    const { count } = await tx.product.updateMany({
      where: { id: productId, status: "AVAILABLE", price: product.price },
      data: { status: "RESERVED" },
    });
    if (count === 0) return "Someone else just ordered this device.";
    const order = await tx.order.create({
      data: {
        ...details, productId, buyerId: user.id, total: product.price,
        ...(payWith === "COD"
          ? { paymentMethod: "COD" as const }
          : { paymentMethod: "ONLINE" as const, expiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000) }),
      },
    });
    return { order };
  });
  if (typeof result === "string") return { error: result };

  let destination = `/dashboard/orders/${result.order.id}?placed=1`;
  if (payWith !== "COD") {
    try {
      destination = await startPayment(result.order.id, payWith);
    } catch (e) {
      console.error("Payment could not start", e);
      destination = `/dashboard/orders/${result.order.id}?payment=failed`;
    }
  }
  redirect(destination);
}

/** Another attempt at an unpaid order, with the same gateway or a different one. */
export async function payOrder(_: State, form: FormData): Promise<State> {
  const user = await requireUser();
  const parsed = z.object({ orderId: id, payWith: gatewayId }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Choose how to pay." };
  const { orderId, payWith } = parsed.data;
  if (!(await allow("pay", user.id, 15, HOUR))) return { error: "Too many attempts. Try again in an hour." };
  const mine = { id: orderId, buyerId: user.id };
  if (!(await db.order.count({ where: mine }))) return { error: "Order not found." };
  // An earlier attempt may have succeeded without the buyer returning here.
  if (await settleOpenPayments(orderId)) {
    revalidatePath("/dashboard", "layout");
    return { ok: "This order is already paid." };
  }
  const { count } = await db.order.updateMany({
    where: { ...mine, status: "PENDING", paymentStatus: "UNPAID", paymentMethod: "ONLINE" },
    data: { expiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000) },
  });
  if (!count) return { error: "This order can no longer be paid." };
  let url: string;
  try {
    url = await startPayment(orderId, payWith);
  } catch (e) {
    console.error("Payment could not start", e);
    return { error: "This gateway is not answering. Choose another one." };
  }
  redirect(url);
}

export async function checkPayment(paymentId: string): Promise<State> {
  const user = await requireUser();
  if (!(await allow("check", user.id, 30, HOUR))) return { error: "Too many checks. Try again in an hour." };
  const payment = await db.payment.findFirst({
    where: { id: id.parse(paymentId), ...(user.role === "ADMIN" ? {} : { order: { buyerId: user.id } }) },
    select: { id: true },
  });
  if (!payment) return { error: "Payment not found." };
  const result = await settlePayment(payment.id);
  revalidatePath("/dashboard", "layout");
  return result?.state === "PAID" ? { ok: "Payment received." } : { error: "No payment received yet." };
}

export async function cancelMyOrder(orderId: string): Promise<State> {
  const user = await requireUser();
  const order = await db.order.findFirst({
    where: { id: id.parse(orderId), OR: [{ buyerId: user.id }, { product: { sellerId: user.id } }] },
  });
  if (!order) return { error: "Order not found." };
  if (order.paymentMethod === "ONLINE" && order.paymentStatus === "UNPAID" && (await settleOpenPayments(order.id))) {
    revalidatePath("/dashboard", "layout");
    return { error: "A payment for this order just arrived, so it was not cancelled." };
  }
  const done = await cancelOrder(order.id);
  revalidatePath("/dashboard", "layout");
  return done ? { ok: "Order cancelled." } : { error: "This order can no longer be cancelled." };
}

export async function reviewSeller(_: State, form: FormData): Promise<State> {
  const user = await requireUser();
  const parsed = z
    .object({
      orderId: id,
      rating: z.coerce.number("Choose a rating.").int().min(1, "Choose a rating.").max(5),
      text: z.string().trim().min(10, "Write at least 10 characters.").max(1000),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { orderId, rating, text } = parsed.data;
  const order = await db.order.findFirst({ where: { id: orderId, buyerId: user.id, status: "DELIVERED" } });
  if (!order) return { error: "You can review a seller after delivery." };
  await db.review.upsert({
    where: { orderId }, create: { orderId, authorId: user.id, rating, text }, update: { rating, text },
  });
  revalidatePath("/dashboard", "layout");
  return { ok: "Thank you. Your review is on the seller's listings." };
}

export async function toggleSaved(productId: string): Promise<State> {
  const user = await requireUser("/products");
  const key = { userId: user.id, productId: id.parse(productId) };
  const removed = await db.savedItem.deleteMany({ where: key });
  if (!removed.count) {
    if (!(await db.product.count({ where: { id: key.productId } }))) return { error: "Listing not found." };
    await db.savedItem.create({ data: key });
  }
  revalidatePath("/", "layout");
  return { ok: removed.count ? "Removed from saved." : "Saved." };
}

const NEXT_STATUS = { PENDING: "CONFIRMED", CONFIRMED: "SHIPPED", SHIPPED: "DELIVERED" } as const;

export async function advanceOrder(orderId: string): Promise<State> {
  const user = await requireRole("SELLER", "ADMIN");
  const order = await db.order.findFirst({ where: { id: id.parse(orderId), product: { sellerId: user.id } } });
  if (!order) return { error: "Order not found." };
  const next = NEXT_STATUS[order.status as keyof typeof NEXT_STATUS];
  if (!next) return { error: "This order is already closed." };
  if (order.paymentMethod === "ONLINE" && order.paymentStatus !== "PAID") return { error: "Waiting for the online payment." };

  const moved = await db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: { status: next, ...(next === "DELIVERED" ? { paymentStatus: "PAID" as const } : {}) },
    });
    if (count && next === "DELIVERED")
      await tx.product.updateMany({ where: { id: order.productId, status: "RESERVED" }, data: { status: "SOLD" } });
    return count > 0;
  });
  revalidatePath("/dashboard", "layout");
  return moved ? { ok: `Order marked ${next.toLowerCase()}.` } : { error: "The order changed. Refresh and try again." };
}

// ---------------------------------------------------------------- listings

const listingSchema = z
  .object({
    title: z.string().trim().min(5, "Use at least 5 characters.").max(90),
    categoryId: id,
    brandId: id,
    condition: z.enum(["EXCELLENT", "GOOD", "FAIR"]),
    price: z.coerce.number("Enter a price.").int("Use whole taka.").min(100, "Minimum is ৳100.").max(900_000, "Maximum is ৳900,000."),
    originalPrice: z.coerce.number("Enter a price.").int("Use whole taka.").min(100, "Minimum is ৳100.").max(5_000_000),
    purchasedAt: z.coerce.date("Choose a date.").max(new Date(Date.now() + 86_400_000), "The date cannot be in the future."),
    location: z.string().trim().min(2, "Enter your area and city.").max(80),
    description: z.string().trim().min(30, "Write at least 30 characters.").max(3000),
  })
  .refine((v) => v.price <= v.originalPrice, { path: ["price"], message: "Must not be above the original price." });

const SPECS = ["Processor", "Memory", "Storage", "Display", "Battery"] as const;

async function readListing(form: FormData) {
  const parsed = listingSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { state: invalid(parsed.error) };
  const tagIds = z.array(id).max(5).safeParse(form.getAll("tags"));
  if (!tagIds.success) return { state: { error: "Choose up to 5 tags." } satisfies State };
  const [category, brand, tags] = await Promise.all([
    db.category.count({ where: { id: parsed.data.categoryId } }),
    db.brand.count({ where: { id: parsed.data.brandId } }),
    db.tag.findMany({ where: { id: { in: tagIds.data } }, select: { id: true } }),
  ]);
  if (!category || !brand) return { state: { error: "Choose a category and a brand." } satisfies State };
  const specs = Object.fromEntries(
    SPECS.flatMap((name) => {
      const value = form.get(`spec-${name}`);
      return typeof value === "string" && value.trim() ? [[name, value.trim().slice(0, 60)]] : [];
    }),
  );
  return { data: { ...parsed.data, specs }, tags };
}

export async function createListing(_: State, form: FormData): Promise<State> {
  const user = await requireRole("SELLER", "ADMIN");
  const input = await readListing(form);
  if (!input.data) return input.state;
  if (!(await allow("listing", user.id, 20, HOUR))) return { error: "Too many listings. Try again in an hour." };

  const file = form.get("image");
  const image = file instanceof File ? await saveImage(file) : { error: "Add a photo of the device." };
  if ("error" in image) return { error: image.error, fields: { image: [image.error] } };

  const base = input.data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "device";
  await db.product.create({
    data: {
      ...input.data,
      slug: `${base}-${crypto.randomUUID().slice(0, 8)}`,
      image: image.url,
      sellerId: user.id,
      tags: { connect: input.tags },
    },
  });
  redirect("/dashboard/listings?added=1");
}

export async function updateListing(_: State, form: FormData): Promise<State> {
  const user = await requireRole("SELLER", "ADMIN");
  const listing = await db.product.findFirst({
    where: { id: String(form.get("listingId")).slice(0, 40), sellerId: user.id, status: { in: ["AVAILABLE", "HIDDEN"] } },
  });
  if (!listing) return { error: "This listing cannot be edited now." };
  const input = await readListing(form);
  if (!input.data) return input.state;

  let image = listing.image;
  const file = form.get("image");
  if (file instanceof File && file.size > 0) {
    if (!(await allow("listing", user.id, 20, HOUR))) return { error: "Too many uploads. Try again in an hour." };
    const saved = await saveImage(file);
    if ("error" in saved) return { error: saved.error, fields: { image: [saved.error] } };
    image = saved.url;
  }
  const specs = { ...(listing.specs as Record<string, string>), ...input.data.specs };
  for (const name of SPECS) if (!(name in input.data.specs)) delete specs[name];
  await db.product.update({ where: { id: listing.id }, data: { ...input.data, specs, image, tags: { set: input.tags } } });
  revalidatePath("/", "layout");
  redirect("/dashboard/listings?saved=1");
}

export async function toggleAdvertised(productId: string): Promise<State> {
  const user = await requireRole("SELLER", "ADMIN");
  const product = await db.product.findFirst({ where: { id: id.parse(productId), sellerId: user.id, status: "AVAILABLE" } });
  if (!product) return { error: "Only listings on sale can be advertised." };
  await db.product.update({ where: { id: product.id }, data: { advertised: !product.advertised } });
  revalidatePath("/", "layout");
  return { ok: product.advertised ? "Removed from the home page." : "Now shown on the home page." };
}

export async function toggleHidden(productId: string): Promise<State> {
  const user = await requireRole("SELLER", "ADMIN");
  const where = { id: id.parse(productId), sellerId: user.id };
  const hidden = await db.product.updateMany({ where: { ...where, status: "AVAILABLE" }, data: { status: "HIDDEN" } });
  const shown = hidden.count
    ? { count: 0 }
    : await db.product.updateMany({ where: { ...where, status: "HIDDEN" }, data: { status: "AVAILABLE" } });
  revalidatePath("/", "layout");
  if (hidden.count) return { ok: "Listing hidden." };
  return shown.count ? { ok: "Listing is on sale again." } : { error: "This listing cannot be changed now." };
}

export async function becomeSeller(): Promise<State> {
  const user = await requireUser();
  await db.user.updateMany({ where: { id: user.id, role: "BUYER" }, data: { role: "SELLER" } });
  revalidatePath("/dashboard", "layout");
  return { ok: "You can now list devices." };
}

export async function reportProduct(_: State, form: FormData): Promise<State> {
  const user = await requireUser("/products");
  const parsed = z
    .object({ productId: id, reason: z.string().trim().min(10, "Write at least 10 characters.").max(500) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  if (!(await allow("report", user.id, 10, HOUR))) return { error: "Too many reports. Try again in an hour." };
  const { productId, reason } = parsed.data;
  if (!(await db.product.count({ where: { id: productId } }))) return { error: "Listing not found." };
  await db.report.upsert({
    where: { userId_productId: { userId: user.id, productId } },
    create: { userId: user.id, productId, reason },
    update: { reason },
  });
  return { ok: "Report sent. An admin will review it." };
}

// ---------------------------------------------------------------- admin

export async function setRole(userId: string, role: "BUYER" | "SELLER" | "ADMIN"): Promise<State> {
  const admin = await requireRole("ADMIN");
  if (userId === admin.id) return { error: "You cannot change your own role." };
  const next = z.enum(["BUYER", "SELLER", "ADMIN"]).parse(role);
  const { count } = await db.user.updateMany({ where: { id: id.parse(userId) }, data: { role: next } });
  revalidatePath("/dashboard/users");
  return count ? { ok: "Role updated." } : { error: "User not found." };
}

export async function toggleSuspended(userId: string): Promise<State> {
  const admin = await requireRole("ADMIN");
  if (userId === admin.id) return { error: "You cannot suspend yourself." };
  const user = await db.user.findUnique({ where: { id: id.parse(userId) } });
  if (!user) return { error: "User not found." };
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { suspended: !user.suspended } }),
    db.session.deleteMany({ where: { userId: user.id } }),
  ]);
  revalidatePath("/", "layout");
  return { ok: user.suspended ? "Account restored." : "Account suspended and signed out." };
}

export async function resolveReport(reportId: string, decision: "dismiss" | "remove"): Promise<State> {
  await requireRole("ADMIN");
  const report = await db.report.findUnique({ where: { id: id.parse(reportId) } });
  if (!report) return { error: "This report was already handled." };
  if (decision === "remove") {
    await db.$transaction([
      db.product.updateMany({
        where: { id: report.productId, status: { not: "SOLD" } },
        data: { status: "REMOVED", advertised: false },
      }),
      db.report.deleteMany({ where: { productId: report.productId } }),
    ]);
  } else {
    await db.report.deleteMany({ where: { id: report.id } });
  }
  revalidatePath("/", "layout");
  return { ok: decision === "remove" ? "Listing removed." : "Report dismissed." };
}
