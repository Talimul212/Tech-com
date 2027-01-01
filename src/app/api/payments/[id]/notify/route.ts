import { settlePayment } from "@/lib/payments";
import { allow } from "@/lib/rate-limit";

/** Server-to-server message from the gateway (IPN or webhook). It arrives even if the buyer closes the browser. */
export async function POST(request: Request, { params }: RouteContext<"/api/payments/[id]/notify">) {
  const { id } = await params;
  if (!(await allow("payment-notify", id.slice(0, 40), 30, 600_000))) return new Response("Slow down", { status: 429 });
  let input: Record<string, string> = {};
  try {
    const entries = request.headers.get("content-type")?.includes("json")
      ? Object.entries((await request.json()) as Record<string, unknown>)
      : [...(await request.formData())];
    input = Object.fromEntries(entries.filter((e): e is [string, string] => typeof e[1] === "string"));
  } catch {
    // An unreadable body is fine: verification does not depend on it.
  }
  const payment = await settlePayment(id, input, "notify");
  return new Response(payment ? "ok" : "unknown payment", { status: payment ? 200 : 404 });
}
