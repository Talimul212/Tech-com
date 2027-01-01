import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { reportProduct, toggleSaved } from "@/actions/shop";
import { ActionButton, ActionForm, Field } from "@/components/form";
import { JsonLd } from "@/components/json-ld";
import { ProductGrid } from "@/components/product-card";
import { db } from "@/lib/db";
import { CONDITIONS, orderedSpecs, percentOff, shortDate, taka } from "@/lib/format";
import { listCards } from "@/lib/products";
import { absolute, breadcrumbs, seo, shorten } from "@/lib/seo";
import { getUser } from "@/lib/session";

const getProduct = cache((slug: string) =>
  db.product.findFirst({
    where: { slug, status: { in: ["AVAILABLE", "RESERVED", "SOLD"] }, seller: { suspended: false } },
    include: { brand: true, category: true, tags: true, seller: { select: { id: true, name: true, createdAt: true } } },
  }),
);

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Listing not found" };
  return seo({
    title: `Used ${p.title}, ${taka(p.price)}`,
    description: shorten(`Grade ${CONDITIONS[p.condition].grade}, in ${p.location}. ${p.description}`),
    path: `/products/${p.slug}`, image: p.image,
  });
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [user, reviews, rating, similar] = await Promise.all([
    getUser(),
    db.review.findMany({ where: { order: { product: { sellerId: p.sellerId } } }, include: { author: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 3 }),
    db.review.aggregate({ where: { order: { product: { sellerId: p.sellerId } } }, _avg: { rating: true }, _count: true }),
    listCards({ categoryId: p.categoryId, id: { not: p.id } }, 4),
  ]);
  const saved = user ? await db.savedItem.count({ where: { userId: user.id, productId: p.id } }) : 0;
  const condition = CONDITIONS[p.condition];
  const off = percentOff(p.price, p.originalPrice);
  const mine = user?.id === p.seller.id;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: p.description,
    image: absolute(p.image),
    sku: p.id,
    category: p.category.name,
    brand: { "@type": "Brand", name: p.brand.name },
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: "BDT",
      url: absolute(`/products/${p.slug}`),
      seller: { "@type": "Person", name: p.seller.name },
      itemCondition: "https://schema.org/UsedCondition",
      availability: `https://schema.org/${p.status === "AVAILABLE" ? "InStock" : "SoldOut"}`,
    },
  };
  const facts = [
    ...orderedSpecs(p.specs),
    ["Brand", p.brand.name],
    ...(p.purchasedAt ? [["First bought", shortDate(p.purchasedAt)]] : []),
    ["Location", p.location],
  ];

  const buy = (className: string) => <Link href={`/checkout/${p.slug}`} className={`btn btn-accent ${className}`}>Buy now</Link>;

  return (
    <div className="pb-28">
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbs([["Shop", "/products"], [p.category.name, `/products?category=${p.category.slug}`], [p.title, `/products/${p.slug}`]])} />
      <div className="wrap grid items-start gap-8 pt-4 lg:grid-cols-[1.45fr_1fr] lg:gap-16">
        <div className="relative aspect-4/3 overflow-hidden rounded-3xl bg-surface lg:sticky lg:top-22 lg:aspect-auto lg:h-[calc(100svh-7rem)]">
          <Image src={p.image} alt={p.title} fill priority sizes="(min-width: 1024px) 60vw, 100vw" className="settle object-cover" />
        </div>
        <div className="lg:py-8">
          <nav aria-label="Breadcrumb" className="text-sm text-muted">
            <Link href="/products" className="hover:text-ink">Shop</Link> / <Link href={`/products?category=${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link>
          </nav>
          <h1 className="mt-4 text-5xl font-light xl:text-6xl">{p.title}</h1>
          <p className="mt-6 text-3xl">{taka(p.price)}</p>
          {off > 0 && <p className="mt-1 text-muted">{off}% below its price when new, {taka(p.originalPrice)}</p>}

          <div className="mt-8 flex gap-3">
            {p.status !== "AVAILABLE" ? (
              <p className="panel w-full p-4 font-medium">{p.status === "SOLD" ? "This device has been sold." : "This device is reserved for another buyer."}</p>
            ) : mine ? (
              <Link href="/dashboard/listings" className="btn btn-quiet flex-1">Manage your listing</Link>
            ) : buy("flex-1")}
            {!mine && (user
              ? <ActionButton action={toggleSaved.bind(null, p.id)} className="btn btn-quiet">{saved ? "Remove from saved" : "Save for later"}</ActionButton>
              : <Link href={`/login?next=/products/${p.slug}`} className="btn btn-quiet">Save for later</Link>)}
          </div>

          <div className="mt-8 flex items-center gap-5 rounded-2xl bg-tag p-5 text-tag-ink">
            <span aria-hidden className="font-display text-6xl leading-none font-light">{condition.grade}</span>
            <p><span className="block font-medium">Grade {condition.grade}, {condition.label.toLowerCase()}</span>{condition.note}</p>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-3">
            {facts.map(([k, v]) => (
              <div key={k} className="panel p-5 last:odd:col-span-2"><dt className="text-sm text-muted">{k}</dt><dd className="mt-1 text-lg leading-snug">{v}</dd></div>
            ))}
          </dl>

          <section className="mt-12">
            <h2 className="text-3xl">In the seller&apos;s words</h2>
            <p className="mt-4 text-lg leading-relaxed whitespace-pre-line">{p.description}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {p.tags.map((t) => <Link key={t.id} href={`/products?tag=${t.slug}`} className="chip">{t.name}</Link>)}
            </div>
          </section>

          <section className="mt-12 border-t border-line pt-8">
            <div className="flex items-center gap-4">
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-ink font-display text-xl text-on-ink">{p.seller.name[0]?.toUpperCase()}</span>
              <div>
                <h2 className="text-xl">{p.seller.name}</h2>
                <p className="mt-1 text-sm text-muted">
                  {rating._count ? `Rated ${rating._avg.rating?.toFixed(1)} of 5 by ${rating._count} ${rating._count === 1 ? "buyer" : "buyers"}. ` : "No reviews yet. "}
                  Member since {shortDate(p.seller.createdAt)}.
                </p>
              </div>
            </div>
            {reviews.length > 0 && (
              <ul className="mt-5 space-y-3">
                {reviews.map((r) => <li key={r.id} className="panel p-5"><p>{r.text}</p><p className="mt-2 text-sm text-muted">{r.author.name.split(" ")[0]}, {r.rating} of 5</p></li>)}
              </ul>
            )}
            {!mine && (
              <details className="mt-5">
                <summary className="text-sm text-muted">Report this listing</summary>
                <div className="mt-4">
                  {user ? (
                    <ActionForm action={reportProduct} submit="Send report">
                      <input type="hidden" name="productId" value={p.id} />
                      <Field name="reason" label="What is wrong with it?" multiline />
                    </ActionForm>
                  ) : <Link className="font-medium text-brand underline" href={`/login?next=/products/${p.slug}`}>Log in to report it</Link>}
                </div>
              </details>
            )}
          </section>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="wrap pt-28"><h2 className="display drift font-light">More {p.category.name.toLowerCase()}</h2><div className="mt-10"><ProductGrid products={similar} /></div></section>
      )}
      {p.status === "AVAILABLE" && !mine && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-line bg-bg px-4 py-3 lg:hidden">
          <p className="text-xl font-medium">{taka(p.price)}</p>{buy("flex-1")}
        </div>
      )}
    </div>
  );
}
