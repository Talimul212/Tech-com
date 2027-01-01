import Image from "next/image";
import Link from "next/link";
import { CONDITIONS, orderedSpecs, percentOff, taka } from "@/lib/format";
import type { CardProduct } from "@/lib/products";

export const GradeTag = ({ condition }: { condition: keyof typeof CONDITIONS }) => (
  <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-sm font-medium text-night">Grade {CONDITIONS[condition].grade}</span>
);

export function ProductCard({ product: p, priority, className = "" }: { product: CardProduct; priority?: boolean; className?: string }) {
  const off = percentOff(p.price, p.originalPrice);
  const specs = orderedSpecs(p.specs).filter(([key]) => key !== "Battery").slice(0, 2).map(([, value]) => value).join(", ");
  return (
    <article className={`group relative ${className}`}>
      <div className="relative aspect-4/5 overflow-hidden rounded-2xl bg-surface">
        <Image
          src={p.image} alt={p.title} fill priority={priority} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 80vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute top-3 left-3"><GradeTag condition={p.condition} /></div>
      </div>
      <div className="mt-4 flex flex-col justify-between gap-x-4 gap-y-1 sm:flex-row">
        <h3 className="sm:text-lg"><Link href={`/products/${p.slug}`} className="after:absolute after:inset-0">{p.title}</Link></h3>
        <p className="shrink-0 text-lg font-medium">{taka(p.price)}</p>
      </div>
      <p className="mt-1 flex flex-col justify-between gap-x-4 text-sm sm:flex-row text-muted">
        <span className="line-clamp-1">{specs || p.brand.name}</span>
        {off > 0 && <span className="shrink-0 text-brand">{off}% below new</span>}
      </p>
    </article>
  );
}

export const ProductGrid = ({ products, narrow }: { products: CardProduct[]; narrow?: boolean }) => (
  <div className={`grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 ${narrow ? "xl:grid-cols-4" : "lg:grid-cols-4"}`}>
    {products.map((p) => <ProductCard key={p.id} product={p} />)}
  </div>
);
