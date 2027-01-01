"use client";

import Link from "next/link";
import { useState } from "react";
import { CONDITIONS, taka } from "@/lib/format";

type Grade = keyof typeof CONDITIONS;

/** `ratios` is the average asking price divided by the price when new, from listings on sale now. */
export function WorthEstimator({ ratios }: { ratios: Partial<Record<Grade, number>> }) {
  const [price, setPrice] = useState(120_000);
  const [grade, setGrade] = useState<Grade>("GOOD");
  const ratio = ratios[grade];
  const round = (n: number) => Math.round(n / 500) * 500;
  return (
    <div className="rounded-3xl bg-white p-6 text-night sm:p-8">
      <label htmlFor="worth-price" className="flex items-baseline justify-between gap-4">
        What did it cost new? <output htmlFor="worth-price" className="text-xl font-medium">{taka(price)}</output>
      </label>
      <input id="worth-price" type="range" min={5000} max={300000} step={1000} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="mt-4 w-full accent-accent" />
      <fieldset className="mt-6">
        <legend>What shape is it in?</legend>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(Object.keys(CONDITIONS) as Grade[]).map((g) => (
            <label key={g} className="cursor-pointer rounded-xl bg-[#f2f3f3] px-3 py-3 text-center font-medium has-checked:bg-night has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-accent">
              <input type="radio" name="worth-grade" className="sr-only" checked={g === grade} onChange={() => setGrade(g)} />{CONDITIONS[g].label}
            </label>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite" className="mt-8 border-t border-[#dfe2e3] pt-6">
        {ratio ? (
          <>
            <p className="font-display text-4xl font-light tracking-tight sm:text-5xl">{taka(round(price * ratio * 0.9))} to {taka(round(price * ratio * 1.1))}</p>
            <p className="mt-2 text-sm text-[#596066]">A rough guide. Grade {CONDITIONS[grade].grade} devices here ask about {Math.round(ratio * 100)}% of their price when new.</p>
          </>
        ) : <p>There are no grade {CONDITIONS[grade].grade} listings to compare with yet.</p>}
      </div>
      <Link href="/dashboard/listings/new" className="btn btn-accent mt-6 w-full">List it for sale</Link>
    </div>
  );
}
