import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { guides } from "@/lib/guides";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.BETTER_AUTH_URL || "http://localhost:3000";
  const products = await db.product.findMany({
    where: { status: "AVAILABLE", seller: { suspended: false } },
    select: { slug: true, updatedAt: true }, orderBy: { createdAt: "desc" }, take: 5000,
  });
  return [
    ...["", "/products", "/blog", "/contact"].map((p) => ({ url: base + p })),
    ...guides.map((g) => ({ url: `${base}/blog/${g.slug}` })),
    ...products.map((p) => ({ url: `${base}/products/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
