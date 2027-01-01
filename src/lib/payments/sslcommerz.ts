import "server-only";
import { credential, request, sameAmount, sandbox } from "./http";
import type { GatewayAdapter } from "./types";

/*
 * SSLCommerz Easy Checkout v4. We open a session and the customer pays on SSLCommerz's page.
 * It then POSTs to our return URL and, separately, to our IPN (notify) URL.
 * Neither is trusted: we ask SSLCommerz about our transaction number ourselves.
 */
const base = () => `https://${sandbox ? "sandbox" : "securepay"}.sslcommerz.com`;
const keys = () => ({
  store_id: credential("SSLCOMMERZ_STORE_ID", "testbox"),
  store_passwd: credential("SSLCOMMERZ_STORE_PASSWORD", "qwerty"),
});

type Session = { status: string; failedreason?: string; GatewayPageURL?: string };
type Transaction = {
  status: string; tran_id: string; amount: string; currency_type?: string; currency_amount?: string;
  bank_tran_id?: string; risk_level?: string; error?: string;
};

export const sslcommerz: GatewayAdapter = {
  id: "SSLCOMMERZ",
  name: "SSLCommerz",
  methods: "Cards, mobile banking, net banking",
  maxAmount: 500_000,
  testHelp: "Card 4111 1111 1111 1111, any future date, CVV 111, OTP 111111",
  configured: () => Object.values(keys()).every(Boolean),

  async create(p, log) {
    const body = {
      total_amount: String(p.amount), currency: "BDT", tran_id: p.id,
      success_url: p.returnUrl, fail_url: p.returnUrl, cancel_url: p.returnUrl, ipn_url: p.notifyUrl,
      cus_name: p.customer.name, cus_email: p.customer.email, cus_phone: p.customer.phone, cus_add1: p.customer.address,
      cus_city: "Dhaka", cus_country: "Bangladesh",
      shipping_method: "NO", product_name: p.title, product_category: "Electronics", product_profile: "general",
    };
    log("create request", body);
    const r = await request<Session>(`${base()}/gwprocess/v4/api.php`, { form: { ...keys(), ...body } });
    log("create response", { status: r.status, failedreason: r.failedreason, GatewayPageURL: r.GatewayPageURL });
    if (r.status !== "SUCCESS" || !r.GatewayPageURL) throw new Error(`SSLCommerz create: ${r.failedreason}`);
    return { redirectUrl: r.GatewayPageURL, gatewayRef: null };
  },

  async verify(p, log) {
    const query = new URLSearchParams({ ...keys(), tran_id: p.id, format: "json" });
    const r = await request<{ element?: Transaction[] }>(`${base()}/validator/api/merchantTransIDvalidationAPI.php?${query}`);
    log("transaction query", r);
    const found = (r.element ?? []).filter((t) => t.tran_id === p.id);
    const good = found.find(
      (t) => (t.status === "VALID" || t.status === "VALIDATED") && sameAmount(t.amount, p.amount) && (t.currency_type ?? "BDT") === "BDT",
    );
    if (good)
      return {
        state: "PAID",
        trxId: good.bank_tran_id,
        note: good.risk_level === "1" ? "SSLCommerz marked this payment as high risk. Check the buyer before shipping." : undefined,
      };
    if (p.params.status === "CANCELLED") return { state: "CANCELLED" };
    if (p.params.status === "FAILED" || found.some((t) => t.status === "FAILED")) return { state: "FAILED", note: p.params.error };
    return { state: "OPEN" };
  },
};
