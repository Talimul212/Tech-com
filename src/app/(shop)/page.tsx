import type { Metadata } from "next";
import { ArrowRight, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { after } from "next/server";
import { GradeExplorer } from "@/components/grade-explorer";
import { JsonLd } from "@/components/json-ld";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { WorthEstimator } from "@/components/worth";
import { db } from "@/lib/db";
import { taka } from "@/lib/format";
import { releaseExpiredOrders } from "@/lib/payments";
import { getFacets, listCards } from "@/lib/products";
import { absolute, seo, SITE_NAME } from "@/lib/seo";

const title = "Used Laptops and Phones in Bangladesh | Tech.com";
const page = seo({
  title, path: "/",
  description: "Buy and sell used laptops, phones, tablets and watches in Bangladesh. Every device has a clear condition grade. Pay by bKash, card or cash on delivery.",
});
export const metadata: Metadata = { ...page, title: { absolute: title } };

const categories = [
  ["laptops", "Laptops", "/images/scenes/laptops.jpg"],
  ["phones", "Phones", "/images/products/iphone-11-pro.jpg"],
  ["tablets", "Tablets", "/images/products/ipad-pro-11.jpg"],
  ["watches", "Watches", "/images/products/apple-watch-5.jpg"],
  ["audio", "Audio", "/images/products/beats-headphones.jpg"],
] as const;

async function getGrades() {
  const grades = ["EXCELLENT", "GOOD", "FAIR"] as const;
  const select = { slug: true, title: true, image: true, price: true, originalPrice: true };
  const [rows, ...found] = await Promise.all([
    db.product.groupBy({ by: ["condition"], where: { status: "AVAILABLE" }, _sum: { price: true, originalPrice: true } }),
    ...grades.map((condition) =>
      db.product.findFirst({ where: { condition, status: "AVAILABLE", seller: { suspended: false } }, orderBy: { price: "desc" }, select }),
    ),
  ]);
  return {
    examples: Object.fromEntries(grades.flatMap((g, i) => (found[i] ? [[g, found[i]]] : []))),
    ratios: Object.fromEntries(rows.flatMap((r) => (r._sum.originalPrice ? [[r.condition, (r._sum.price ?? 0) / r._sum.originalPrice]] : []))),
  };
}

export default async function Home() {
  const [advertised, latest, { tags }, grades, total] = await Promise.all([
    listCards({ advertised: true }, 8), listCards({ advertised: false }, 8), getFacets(), getGrades(),
    db.product.count({ where: { status: "AVAILABLE", seller: { suspended: false } } }),
  ]);
  after(releaseExpiredOrders);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "WebSite", "@id": absolute("/#site"), name: SITE_NAME, url: absolute("/"), publisher: { "@id": absolute("/#org") } },
            { "@type": "Organization", "@id": absolute("/#org"), name: SITE_NAME, url: absolute("/"), logo: absolute("/images/icon-512.png") },
          ],
        }}
      />
      <section className="relative -mt-18 flex min-h-[max(40rem,100svh)] flex-col justify-end overflow-hidden bg-night text-white">
        <Image src="/images/scenes/hero.jpg" alt="A half-open laptop glowing in the dark" fill priority sizes="100vw" className="settle object-cover object-[68%_30%] sm:object-[50%_35%]" />
        <div className="absolute inset-0 bg-linear-to-t from-night via-night/20 to-night/50" />
        <div className="wrap relative pt-40 pb-8">
          <h1 className="rise max-w-[13ch] font-light" style={{ fontSize: "clamp(3.25rem, 9.5vw, 9rem)", lineHeight: 0.92 }}>Good tech, second owner.</h1>
          <div className="rise mt-8 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between" style={{ animationDelay: "120ms" }}>
            <form action="/products" role="search" className="flex w-full max-w-xl items-center gap-2 rounded-full bg-white p-2 pl-6 text-night">
              <Search aria-hidden className="size-5 shrink-0" />
              <input name="q" type="search" aria-label="Search devices" placeholder={`Search ${total} devices`} className="h-11 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-[#596066]" />
              <button className="btn btn-accent min-h-11">Search</button>
            </form>
            {advertised.length > 0 && (
              <ul className="hidden gap-3 lg:flex">
                {advertised.slice(0, 3).map((p) => (
                  <li key={p.id}>
                    <Link href={`/products/${p.slug}`} className="group flex w-56 items-center gap-3 rounded-2xl bg-night/80 p-2 pr-4 ring-1 ring-white/15 transition-colors hover:bg-white hover:text-night">
                      <Image src={p.image} alt="" width={112} height={112} className="size-14 rounded-xl object-cover" />
                      <span className="min-w-0"><span className="block truncate text-sm">{p.title}</span><span className="block font-medium">{taka(p.price)}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section aria-label="Categories" className="wrap pt-4">
        <ul className="flex flex-col gap-3 md:h-105 md:flex-row">
          {categories.map(([slug, name, image], i) => (
            <li key={slug} className={`group relative h-32 overflow-hidden rounded-3xl transition-[flex-grow] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] md:h-auto md:basis-0 md:hover:grow-[2.4] ${i === 0 ? "md:grow-2" : "md:grow"}`}>
              <Link href={`/products?category=${slug}`} className="block h-full">
                <Image src={image} alt="" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />
                <span className="absolute inset-0 bg-linear-to-t from-night/80 to-transparent" />
                <span className="absolute inset-x-5 bottom-4 flex items-center justify-between font-display text-2xl text-white">{name}<ArrowRight aria-hidden className="size-6 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          {tags.map((t) => <Link key={t.id} href={`/products?tag=${t.slug}`} className="chip">{t.name}</Link>)}
        </div>
      </section>

      {advertised.length > 0 && (
        <section className="wrap pt-28">
          <h2 className="display drift max-w-[16ch] font-light">Sellers are putting these forward</h2>
          <div className="rail mt-10">
            {advertised.map((p) => <ProductCard key={p.id} product={p} className="w-[78vw] sm:w-88" />)}
          </div>
        </section>
      )}

      <section className="wrap pt-28"><GradeExplorer examples={grades.examples} /></section>

      <section className="wrap pt-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="display drift font-light">Just listed</h2>
          <Link href="/products" className="btn btn-quiet">See all {total} devices</Link>
        </div>
        <div className="mt-10"><ProductGrid products={latest} /></div>
      </section>

      <section id="worth" className="relative mt-28 overflow-hidden bg-night text-white">
        <Image src="/images/scenes/retro.jpg" alt="" fill sizes="100vw" className="object-cover opacity-70" />
        <div className="absolute inset-0 bg-linear-to-r from-night/90 to-night/30" />
        <div className="wrap relative grid items-center gap-12 py-24 lg:grid-cols-[1.2fr_1fr] lg:py-32">
          <div>
            <h2 className="display max-w-[12ch] font-light">What is yours worth?</h2>
            <p className="mt-6 max-w-md text-xl text-white/80">Add a photo, pick an honest grade and set your price. You get the buyer&apos;s address when the order comes in.</p>
          </div>
          <WorthEstimator ratios={grades.ratios} />
        </div>
      </section>
    </>
  );
}
