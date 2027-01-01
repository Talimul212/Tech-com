import "server-only";

export const sandbox = process.env.PAYMENTS_MODE === "sandbox";
export const live = process.env.PAYMENTS_MODE === "live";

/** In sandbox mode the gateway's published test value is used. In live mode only your own value counts. */
export const credential = (name: string, testValue: string) => (sandbox ? testValue : live ? process.env[name] || "" : "");

export async function request<T>(url: string, init: { headers?: Record<string, string>; json?: unknown; form?: Record<string, string> } = {}) {
  const res = await fetch(url, {
    method: init.json || init.form ? "POST" : "GET",
    headers: { accept: "application/json", ...(init.json ? { "content-type": "application/json" } : {}), ...init.headers },
    body: init.json ? JSON.stringify(init.json) : init.form ? new URLSearchParams(init.form) : undefined,
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`${new URL(url).host} answered ${res.status} without JSON`);
  }
}

/** Compares money without floating point: "500.00" and 500 are equal, "500.01" is not. */
export const sameAmount = (received: unknown, expected: number) =>
  Math.round(Number(received) * 100) === expected * 100;
