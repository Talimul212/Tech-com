import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { guides } from "@/lib/guides";
import { seo } from "@/lib/seo";

export const metadata: Metadata = seo({
  title: "Guides to Buying and Selling Used Electronics",
  description: "Short guides for used laptops and phones: what to check before you pay, what to wipe before you sell, and how much memory you need.",
  path: "/blog",
});

export default function Blog() {
  return (
    <div className="wrap pt-12 pb-28">
      <h1 className="display max-w-[16ch] font-light">Buy and sell with fewer surprises</h1>
      <ul className="mt-14 grid gap-x-6 gap-y-12 md:grid-cols-3">
        {guides.map((g) => (
          <li key={g.slug}>
            <Link href={`/blog/${g.slug}`} className="group block">
              <Image src={g.image} alt="" width={800} height={600} sizes="(min-width: 768px) 33vw, 100vw" className="aspect-4/5 w-full rounded-3xl object-cover" />
              <h2 className="mt-5 text-3xl font-light">{g.title}</h2>
              <p className="mt-2 text-muted">{g.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
