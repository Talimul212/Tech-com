import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { guides } from "@/lib/guides";

export const metadata: Metadata = { title: "Guides", description: "Short guides to buying and selling used electronics." };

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
