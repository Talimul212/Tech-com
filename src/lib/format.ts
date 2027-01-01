export const taka = (n: number) => `৳${n.toLocaleString("en-IN")}`;
export const shortDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
export const percentOff = (price: number, original: number) =>
  original > price ? Math.round((1 - price / original) * 100) : 0;

export const CONDITIONS = {
  EXCELLENT: { grade: "A", label: "Excellent", note: "Looks close to new. No marks visible at arm's length." },
  GOOD: { grade: "B", label: "Good", note: "Light marks from normal use. Everything works." },
  FAIR: { grade: "C", label: "Fair", note: "Visible wear. Everything works." },
} as const;

const SPEC_ORDER = ["Processor", "Graphics", "Memory", "Storage", "Display", "Size", "Type", "Network", "Battery"];
const rank = (key: string) => (SPEC_ORDER.indexOf(key) + 1 || 99);
/** Postgres does not keep the key order of JSON, so the display order is set here. */
export const orderedSpecs = (specs: unknown) =>
  Object.entries((specs ?? {}) as Record<string, string>).sort(([a], [b]) => rank(a) - rank(b));

const STATUS = { PENDING: "Waiting for seller", CONFIRMED: "Confirmed", SHIPPED: "On the way", DELIVERED: "Delivered", CANCELLED: "Cancelled" };
export const ADVANCE: Partial<Record<keyof typeof STATUS, string>> = { PENDING: "Confirm order", CONFIRMED: "Mark shipped", SHIPPED: "Mark delivered" };
export const orderStatus = (o: { status: keyof typeof STATUS; paymentMethod: string; paymentStatus: string }) =>
  o.status === "PENDING" && o.paymentMethod === "ONLINE" && o.paymentStatus === "UNPAID" ? "Waiting for payment" : STATUS[o.status];
export const PAYMENT_STATE = { INITIATED: "Not finished", PAID: "Paid", FAILED: "Failed", CANCELLED: "Cancelled", REFUND_DUE: "Refund due" };
export const dateTime = (d: Date) =>
  d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
