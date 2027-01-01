import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { guides } from "@/lib/guides";
import { absolute } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const onSale = { status: "AVAILABLE" as const, seller: { suspended: false } };
  const [products, categories] = await Promise.all([
    db.product.findMany({ where: onSale, select: { slug: true, image: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 5000 }),
    db.category.findMany({ where: { products: { some: onSale } }, select: { slug: true }, orderBy: { slug: "asc" } }),
  ]);
  const newest = products[0]?.updatedAt;
  return [
    { url: absolute("/"), lastModified: newest },
    { url: absolute("/products"), lastModified: newest },
    ...categories.map((c) => ({ url: absolute(`/products?category=${c.slug}`) })),
    { url: absolute("/blog") },
    ...guides.map((g) => ({ url: absolute(`/blog/${g.slug}`), images: [absolute(g.image)] })),
    { url: absolute("/contact") },
    ...products.map((p) => ({ url: absolute(`/products/${p.slug}`), lastModified: p.updatedAt, images: [absolute(p.image).replace(/&/g, "&amp;")] })),
  ];
}
