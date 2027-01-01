import "server-only";
import { credential, request, sameAmount, sandbox } from "./http";
import type { GatewayAdapter } from "./types";

/* shurjoPay. Get a short-lived token, create the payment, then verify it by shurjoPay's order number. */
const base = () => `https://${sandbox ? "sandbox" : "engine"}.shurjopayment.com/api`;
const keys = () => ({
  username: credential("SHURJOPAY_USERNAME", "sp_sandbox"),
  password: credential("SHURJOPAY_PASSWORD", "pyyk97hu&6u6"),
  prefix: credential("SHURJOPAY_PREFIX", "SP"),
});

type Token = { token?: string; store_id?: number; message?: string };
type Created = { checkout_url?: string; sp_order_id?: string; message?: string };
type Check = {
  order_id: string; customer_order_id: string; sp_code: string | number; sp_message?: string;
  amount: string; currency: string; bank_trx_id?: string | null;
};

async function login() {
  const { username, password } = keys();
  const r = await request<Token>(`${base()}/get_token`, { json: { username, password } });
  if (!r.token) throw new Error(`shurjoPay token: ${r.message}`);
  return { token: r.token, store_id: r.store_id };
}

export const shurjopay: GatewayAdapter = {
  id: "SHURJOPAY",
  name: "shurjoPay",
  methods: "Cards, mobile banking, internet banking",
  testHelp: "Card 4444 4444 4444 4444, any future date, CVV 123, then press SUCCESS or FAILED",
  configured: () => Object.values(keys()).every(Boolean),

  async create(p, log) {
    const { token, store_id } = await login();
    const body = {
      prefix: keys().prefix, store_id, amount: p.amount, currency: "BDT", order_id: p.id,
      return_url: p.returnUrl, cancel_url: p.returnUrl, client_ip: "127.0.0.1",
      customer_name: p.customer.name, customer_email: p.customer.email, customer_phone: p.customer.phone,
      customer_address: p.customer.address, customer_city: "Dhaka",
    };
    log("create request", body);
    const r = await request<Created>(`${base()}/secret-pay`, { headers: { authorization: `Bearer ${token}` }, json: { ...body, token } });
    log("create response", { ...r, checkout_url: r.checkout_url?.split("?")[0] });
    if (!r.checkout_url || !r.sp_order_id) throw new Error(`shurjoPay create: ${r.message}`);
    return { redirectUrl: r.checkout_url, gatewayRef: r.sp_order_id };
  },

  async verify(p, log) {
    if (!p.gatewayRef) return { state: "FAILED" };
    const { token } = await login();
    const r = await request<Check[] | { message?: string }>(`${base()}/verification`, {
      headers: { authorization: `Bearer ${token}` },
      json: { order_id: p.gatewayRef },
    });
    log("verification", r);
    const check = Array.isArray(r) ? r.find((c) => c.order_id === p.gatewayRef && c.customer_order_id === p.id) : undefined;
    if (!check) return { state: "OPEN" };
    switch (String(check.sp_code)) {
      case "1000":
        return sameAmount(check.amount, p.amount) && check.currency === "BDT"
          ? { state: "PAID", trxId: check.bank_trx_id ?? undefined }
          : { state: "FAILED", note: "The paid amount does not match the order." };
      case "1068":
        return { state: "OPEN" };
      case "1002":
        return { state: "CANCELLED" };
      default:
        return { state: "FAILED" };
    }
  },
};
