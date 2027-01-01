import "server-only";
import { credential, request, sameAmount, sandbox } from "./http";
import type { GatewayAdapter } from "./types";

/*
 * bKash Tokenized Checkout. Three server calls:
 *   1. grant   -> a token valid for one hour
 *   2. create  -> a bKash page where the customer enters number, OTP and PIN
 *   3. execute -> only now does the money move
 * Because we trigger step 3 ourselves, we can refuse to take money for a cancelled order.
 */
const base = () => `https://tokenized.${sandbox ? "sandbox" : "pay"}.bka.sh/v1.2.0-beta/tokenized/checkout`;
const keys = () => ({
  username: credential("BKASH_USERNAME", "sandboxTokenizedUser02"),
  password: credential("BKASH_PASSWORD", "sandboxTokenizedUser02@12345"),
  appKey: credential("BKASH_APP_KEY", "4f6o0cjiki2rfm34kfdadl1eqq"),
  appSecret: credential("BKASH_APP_SECRET", "2is7hdktrekvrbljjh44ll3d9l1dtjo4pasmjvs5vl5qr3fug4b"),
});

type Reply = {
  statusCode?: string; statusMessage?: string; paymentID?: string; bkashURL?: string; transactionStatus?: string;
  verificationStatus?: string; trxID?: string; amount?: string; currency?: string; merchantInvoice?: string;
};

let token: { value: string; expires: number } | null = null;

async function headers() {
  const k = keys();
  if (!token || token.expires < Date.now()) {
    const r = await request<{ id_token?: string; statusMessage?: string }>(`${base()}/token/grant`, {
      headers: { username: k.username, password: k.password },
      json: { app_key: k.appKey, app_secret: k.appSecret },
    });
    if (!r.id_token) throw new Error(`bKash token: ${r.statusMessage}`);
    token = { value: r.id_token, expires: Date.now() + 50 * 60_000 };
  }
  return { authorization: token.value, "x-app-key": k.appKey };
}

export const bkash: GatewayAdapter = {
  id: "BKASH",
  name: "bKash",
  methods: "bKash wallet",
  testHelp: "Wallet 01770618575 or 01929918378, OTP 123456, PIN 12121",
  configured: () => Object.values(keys()).every(Boolean),

  async create(p, log) {
    const body = {
      mode: "0011", payerReference: p.id, callbackURL: p.returnUrl, amount: String(p.amount),
      currency: "BDT", intent: "sale", merchantInvoiceNumber: p.id,
    };
    log("create request", body);
    const r = await request<Reply>(`${base()}/create`, { headers: await headers(), json: body });
    log("create response", r);
    if (r.statusCode !== "0000" || !r.bkashURL || !r.paymentID) throw new Error(`bKash create: ${r.statusMessage}`);
    return { redirectUrl: r.bkashURL, gatewayRef: r.paymentID };
  },

  async verify(p, log) {
    if (!p.gatewayRef) return { state: "FAILED" };
    const call = async (path: string) => {
      const r = await request<Reply>(`${base()}/${path}`, { headers: await headers(), json: { paymentID: p.gatewayRef } });
      log(path, r);
      return r;
    };
    const paid = (r: Reply) => r.transactionStatus === "Completed" && sameAmount(r.amount, p.amount) && r.currency === "BDT";

    let status = await call("payment/status");
    const authorised = p.params.status === "success" || status.verificationStatus === "Complete";
    if (status.transactionStatus === "Initiated" && authorised && p.mayCapture) {
      const executed = await call("execute");
      if (paid(executed)) return { state: "PAID", trxId: executed.trxID };
      // Execute can time out after the money moved, so the final word comes from a second status check.
      status = await call("payment/status");
      if (!paid(status) && executed.statusCode !== "0000") return { state: "FAILED", note: executed.statusMessage };
    }
    if (paid(status)) return { state: "PAID", trxId: status.trxID };
    if (p.params.status === "cancel") return { state: "CANCELLED" };
    if (p.params.status === "failure") return { state: "FAILED" };
    return { state: status.transactionStatus === "Initiated" ? "OPEN" : "FAILED" };
  },
};
