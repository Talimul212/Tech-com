"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";

type Option = { value: string; label: string };
type Values = Partial<Record<"q" | "category" | "brand" | "tag" | "condition" | "min" | "max" | "sort", string | number>>;

/** Applies each change at once. It is also a plain GET form, so it works before the script loads. */
export function FilterBar({ values, selects, active }: { values: Values; selects: { name: keyof Values; label: string; options: Option[] }[]; active: number }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const apply = () => {
    const query = new URLSearchParams();
    for (const [k, v] of new FormData(form.current!)) if (typeof v === "string" && v.trim()) query.set(k, v.trim());
    start(() => router.push(query.size ? `/products?${query}` : "/products", { scroll: false }));
  };
  return (
    <form
      ref={form} action="/products" aria-busy={pending}
      className={`flex flex-wrap items-center gap-2 transition-opacity ${pending ? "opacity-60" : ""}`}
      onSubmit={(e) => { e.preventDefault(); apply(); }}
    >
      {(["q", "category", "tag"] as const).map((k) => values[k] !== undefined && <input key={k} type="hidden" name={k} value={values[k]} />)}
      <SlidersHorizontal aria-hidden className="mr-1 size-5 text-muted" />
      {selects.map((s) => (
        <select key={s.name} name={s.name} aria-label={s.label} defaultValue={values[s.name] ?? ""} data-on={Boolean(values[s.name])} className="pill-select" onChange={apply}>
          <option value="">{s.label}</option>
          {s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ))}
      <div className="flex items-center rounded-full bg-surface pr-1 pl-4 text-sm">
        <span aria-hidden>৳</span>
        <input name="min" type="number" min={0} inputMode="numeric" defaultValue={values.min} aria-label="Lowest price" placeholder="Min" className="h-10 w-18 bg-transparent px-2 outline-offset-0" onBlur={(e) => e.target.value !== String(values.min ?? "") && apply()} />
        <span aria-hidden className="text-muted">to</span>
        <input name="max" type="number" min={0} inputMode="numeric" defaultValue={values.max} aria-label="Highest price" placeholder="Max" className="h-10 w-20 bg-transparent px-2 outline-offset-0" onBlur={(e) => e.target.value !== String(values.max ?? "") && apply()} />
      </div>
      <button className="sr-only">Apply filters</button>
      {active > 0 && <button type="button" className="inline-flex min-h-10 items-center gap-1 px-3 text-sm font-medium text-brand" onClick={() => start(() => router.push("/products"))}><X aria-hidden className="size-4" /> Clear filters</button>}
    </form>
  );
}
