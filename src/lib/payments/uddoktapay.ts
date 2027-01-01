import "server-only";
import { credential, request, sameAmount, sandbox } from "./http";
import type { GatewayAdapter } from "./types";

/*
 * UddoktaPay collects bKash, Nagad, Rocket and bank transfers into the merchant's own accounts.
 * The invoice number is known only when the customer returns, so it is matched to our payment by metadata.
 */
const base = () => (sandbox ? "https://sandbox.uddoktapay.com" : (process.env.UDDOKTAPAY_URL || "").replace(/\/$/, ""));
const key = () => credential("UDDOKTAPAY_API_KEY", "982d381360a69d419689740d9f2e26ce36fb7a50");
const auth = () => ({ "RT-UDDOKTAPAY-API-KEY": key() });

type Charge = { status?: boolean; message?: string; payment_url?: string };
type Invoice = {
  status?: string; invoice_id?: string; amount?: string; transaction_id?: string; message?: string;
  metadata?: { payment_id?: string };
};

export const uddoktapay: GatewayAdapter = {
  id: "UDDOKTAPAY",
  name: "UddoktaPay",
  methods: "bKash, Nagad, Rocket, bank",
  testHelp: "Choose any method and follow the test steps on the page",
  configured: () => Boolean(base() && key()),

  async create(p, log) {
    const body = {
      full_name: p.customer.name, email: p.customer.email, amount: String(p.amount), metadata: { payment_id: p.id },
      redirect_url: p.returnUrl, cancel_url: `${p.returnUrl}?status=cancel`, webhook_url: p.notifyUrl, return_type: "GET",
    };
    log("create request", body);
    const r = await request<Charge>(`${base()}/api/checkout-v2`, { headers: auth(), json: body });
    log("create response", r);
    if (!r.status || !r.payment_url) throw new Error(`UddoktaPay create: ${r.message}`);
    return { redirectUrl: r.payment_url, gatewayRef: null };
  },

  async verify(p, log) {
    const invoice = p.gatewayRef ?? p.params.invoice_id;
    if (!invoice) return { state: p.params.status === "cancel" ? "CANCELLED" : "OPEN" };
    const r = await request<Invoice>(`${base()}/api/verify-payment`, { headers: auth(), json: { invoice_id: invoice } });
    log("verify-payment", r);
    // Without this check, one paid invoice could be replayed for another order.
    if (r.metadata?.payment_id !== p.id) return { state: "OPEN" };
    if (r.status === "COMPLETED")
      return sameAmount(r.amount, p.amount)
        ? { state: "PAID", trxId: r.transaction_id, gatewayRef: invoice }
        : { state: "FAILED", note: "The paid amount does not match the order." };
    return { state: r.status === "PENDING" ? "OPEN" : "FAILED", gatewayRef: invoice };
  },
};
