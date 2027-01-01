"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CONDITIONS, taka } from "@/lib/format";

type Grade = keyof typeof CONDITIONS;
type Example = { slug: string; title: string; image: string; price: number; originalPrice: number };

/** Each grade is explained with a device that is really on sale in that grade. */
export function GradeExplorer({ examples }: { examples: Partial<Record<Grade, Example>> }) {
  const [grade, setGrade] = useState<Grade>("EXCELLENT");
  const example = examples[grade];
  return (
    <div className="grid items-stretch gap-4 lg:grid-cols-[1fr_1.2fr]">
      <div className="flex flex-col rounded-3xl bg-slab p-6 text-white sm:p-10">
        <h2 className="text-4xl font-light sm:text-5xl">One letter tells you what to expect</h2>
        <div role="group" aria-label="Choose a grade" className="mt-10 grid grid-cols-3 gap-2">
          {(Object.keys(CONDITIONS) as Grade[]).map((g) => (
            <button
              key={g} type="button" aria-pressed={g === grade} onClick={() => setGrade(g)}
              className="rounded-2xl bg-white/10 py-4 font-display text-5xl font-light transition-colors hover:bg-white/20 aria-pressed:bg-accent aria-pressed:text-on-accent sm:py-6 sm:text-7xl"
            >
              {CONDITIONS[g].grade}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="my-8">
          <h3 className="text-2xl">{CONDITIONS[grade].label}</h3>
          <p className="mt-2 max-w-sm text-lg text-white/75">{CONDITIONS[grade].note}</p>
        </div>
        <Link href={`/products?condition=${grade}`} className="btn self-start bg-white text-night hover:bg-accent lg:mt-auto">See grade {CONDITIONS[grade].grade} devices</Link>
      </div>
      <div className="relative min-h-90 overflow-hidden rounded-3xl bg-surface">
        {example ? (
          <Link href={`/products/${example.slug}`} className="group block h-full">
            <Image key={example.image} src={example.image} alt={example.title} fill sizes="(min-width: 1024px) 55vw, 100vw" className="settle object-cover" />
            <span className="absolute inset-x-4 bottom-4 flex flex-wrap items-baseline justify-between gap-x-6 rounded-2xl bg-white px-5 py-4 text-night">
              <span className="text-lg font-medium">{example.title}</span>
              <span>{taka(example.price)} <span className="text-sm text-[#596066]">was {taka(example.originalPrice)} new</span></span>
            </span>
          </Link>
        ) : <p className="grid h-full place-items-center p-10 text-muted">Nothing in this grade right now.</p>}
      </div>
    </div>
  );
}
