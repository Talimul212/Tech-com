"use client";

import { useState } from "react";
import { taka } from "@/lib/format";

export type Week = { label: string; total: number; count: number };

const short = (n: number) => (n >= 100_000 ? `৳${+(n / 100_000).toFixed(1)} lakh` : n >= 1000 ? `৳${n / 1000}K` : `৳${n}`);

/** Hatching marks the bars that are not in focus, so the bold one reads first. */
const HATCH = "repeating-linear-gradient(135deg, currentColor 0 2px, transparent 2px 6px)";

type Props = { title: string; weeks: Week[]; unit?: string; bold?: boolean; children?: React.ReactNode };

export function WeekChart({ title, weeks, unit = "Week of", bold, children }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const highest = Math.max(...weeks.map((w) => w.total));
  const step = [1000, 2500, 5000, 10_000, 25_000, 50_000, 100_000, 200_000, 500_000, 1_000_000, 5_000_000].find((s) => s * 4 >= highest) ?? Math.ceil(highest / 4);
  const top = step * 4;
  const best = weeks.findIndex((w) => w.total === highest);
  const devices = (n: number) => `${n} ${n === 1 ? "device" : "devices"}`;

  return (
    <section className={bold ? "flex h-full flex-col rounded-[1.75rem] bg-accent p-6 text-on-accent [--ink:#1a0802] [--on-ink:#ffffff] [--line:rgb(26_8_2/0.2)] [--muted:#1a0802] sm:p-7" : "panel flex flex-col p-6"}>
      <h2 className={bold ? "text-lg tracking-normal" : "text-2xl"}>{title}</h2>
      {children}
      {highest === 0 ? <p className="my-auto py-16 text-center text-muted">Delivered orders will build this chart.</p> : (
        <>
          <div className="mt-8 grid flex-1 grid-cols-[auto_minmax(0,1fr)] grid-rows-[1fr_auto] gap-x-3">
            <div aria-hidden className="relative w-14 text-right text-xs text-muted tabular-nums">
              {[0, 1, 2, 3, 4].map((i) => <span key={i} className="absolute right-0 translate-y-1/2" style={{ bottom: `${i * 25}%` }}>{i ? short(step * i) : "0"}</span>)}
            </div>
            <div className="relative min-h-60" onPointerLeave={() => setActive(null)}>
              {[0, 1, 2, 3, 4].map((i) => <span key={i} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ bottom: `${i * 25}%` }} />)}
              <ul className="absolute inset-0 flex">
                {weeks.map((w, i) => (
                  <li key={w.label} className="relative flex-1">
                    <button
                      type="button" aria-label={`${unit} ${w.label}: ${taka(w.total)}, ${devices(w.count)}`}
                      className="flex size-full cursor-default items-end justify-center"
                      onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
                    >
                      <span
                        className={`relative w-3/5 transition-[height] duration-500 ease-out ${bold ? `max-w-11 rounded-t-xl border-current ${w.total ? "border-2 border-b-0" : ""}` : "max-w-6 rounded-t-sm bg-chart"} ${!bold && active !== null && active !== i ? "opacity-45" : ""}`}
                        style={{ height: `${(w.total / top) * 100}%`, ...(bold && { background: i === (active ?? best) ? "currentColor" : HATCH }) }}
                      >
                        {i === best && active === null && <span className="absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 px-1 text-xs font-medium whitespace-nowrap">{taka(w.total)}</span>}
                      </span>
                    </button>
                    {active === i && (
                      <div className={`pointer-events-none absolute z-10 rounded-xl bg-ink px-3 py-2 text-sm whitespace-nowrap text-on-ink ${i > weeks.length / 2 ? "right-1/2" : "left-1/2"}`} style={{ bottom: `min(calc(${(w.total / top) * 100}% + 0.5rem), 75%)` }}>
                        <p className="font-medium">{taka(w.total)}</p><p className="opacity-75">{devices(w.count)}, {unit.toLowerCase()} {w.label}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <span />
            <div aria-hidden className="mt-2 flex text-xs text-muted">
              {weeks.map((w, i) => <span key={w.label} className={`flex w-0 flex-1 justify-center whitespace-nowrap ${i % Math.ceil(weeks.length / 5) ? "invisible" : ""}`}><span className="shrink-0">{w.label}</span></span>)}
            </div>
          </div>
          <details className="mt-5 text-sm">
            <summary className="text-muted">Show as a table</summary>
            <table className="table mt-2">
              <thead><tr><th>{unit}</th><th className="text-right">Devices</th><th className="text-right">Sales</th></tr></thead>
              <tbody>{weeks.map((w) => <tr key={w.label}><td>{w.label}</td><td className="text-right tabular-nums">{w.count}</td><td className="text-right tabular-nums">{taka(w.total)}</td></tr>)}</tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}
