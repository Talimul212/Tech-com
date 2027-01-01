import { settlePayment } from "@/lib/payments";
import { allow } from "@/lib/rate-limit";
import { siteUrl } from "@/lib/site";

/**
 * The buyer's browser lands here from the gateway, by GET or by a cross-site POST that carries no login cookie.
 * So nothing here depends on who is calling: the gateway is asked for the truth, then the buyer goes to the order page.
 */
async function handle(request: Request, { params }: RouteContext<"/api/payments/[id]/return">) {
  const { id } = await params;
  const input = new URL(request.url).searchParams;
  if (request.method === "POST")
    for (const [k, v] of await request.formData().catch(() => new FormData())) if (typeof v === "string") input.set(k, v);

  const go = (path: string) => new Response(null, { status: 303, headers: { location: `${siteUrl}${path}` } });
  if (!(await allow("payment-return", id.slice(0, 40), 20, 600_000))) return go("/dashboard");
  const payment = await settlePayment(id, Object.fromEntries(input), "return");
  return go(payment ? `/dashboard/orders/${payment.orderId}?payment=${payment.state.toLowerCase()}` : "/dashboard");
}

export { handle as GET, handle as POST };
