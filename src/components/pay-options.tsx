import type { availableGateways } from "@/lib/payments";

const MARK: Record<string, [letter: string, colour: string]> = {
  COD: ["৳", "#0b6b52"], BKASH: ["b", "#d1115f"], SSLCOMMERZ: ["S", "#1c5aa8"], SHURJOPAY: ["sp", "#0f7a40"], UDDOKTAPAY: ["U", "#5a3ce0"],
};

export function PayOptions({ gateways, cod, testMode }: { gateways: ReturnType<typeof availableGateways>; cod?: boolean; testMode: boolean }) {
  const options = [
    ...(cod ? [{ id: "COD", name: "Cash on delivery", methods: "Pay when the device arrives", testHelp: null }] : []),
    ...gateways,
  ];
  return (
    <fieldset>
      <legend className="mb-3 font-display text-2xl tracking-tight">How do you want to pay?</legend>
      <div className="space-y-2">
        {options.map((g, i) => {
          const [letter, colour] = MARK[g.id];
          return (
            <label key={g.id} className="group block cursor-pointer rounded-2xl bg-surface p-4 ring-1 ring-line transition-shadow ring-inset hover:ring-muted has-checked:ring-2 has-checked:ring-ink has-focus-visible:outline-2 has-focus-visible:outline-accent">
              <span className="flex items-center gap-4">
                <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl font-display text-lg font-semibold text-white" style={{ background: colour }}>{letter}</span>
                <span className="min-w-0 flex-1"><span className="block font-medium">{g.name}</span><span className="block text-sm text-muted">{g.methods}</span></span>
                <input type="radio" name="payWith" value={g.id} defaultChecked={i === 0} className="size-5 shrink-0 accent-ink outline-none" />
              </span>
              {g.testHelp && <span className="mt-3 hidden rounded-xl bg-tag px-4 py-3 text-sm text-tag-ink group-has-checked:block">To test: {g.testHelp}</span>}
            </label>
          );
        })}
      </div>
      {testMode && gateways.length > 0 && <p className="mt-3 text-sm text-muted">Online payment is in test mode, so no real money moves. Never enter a real card, number or PIN.</p>}
    </fieldset>
  );
}
