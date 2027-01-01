import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";

export const PAGE_SIZE = 12;
export type Search = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 80) || undefined;
const int = (v: string | undefined) => (v && /^\d{1,8}$/.test(v) ? Number(v) : undefined);

export function parseFilters(s: Search) {
  const condition = one(s.condition);
  const sort = one(s.sort);
  return {
    q: one(s.q),
    category: one(s.category),
    brand: one(s.brand),
    tag: one(s.tag),
    condition: condition === "EXCELLENT" || condition === "GOOD" || condition === "FAIR" ? condition : undefined,
    min: int(one(s.min)),
    max: int(one(s.max)),
    sort: sort === "price-asc" || sort === "price-desc" ? sort : undefined,
    page: Math.min(Math.max(int(one(s.page)) ?? 1, 1), 1000),
  } as const;
}
export type Filters = ReturnType<typeof parseFilters>;

const cardSelect = {
  id: true, slug: true, title: true, price: true, originalPrice: true, condition: true, location: true, image: true,
  status: true, specs: true, brand: { select: { name: true } }, tags: { select: { slug: true, name: true }, take: 2 },
} satisfies Prisma.ProductSelect;
export type CardProduct = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

export async function searchProducts(f: Filters) {
  const where: Prisma.ProductWhereInput = {
    status: "AVAILABLE",
    seller: { suspended: false },
    category: f.category ? { slug: f.category } : undefined,
    brand: f.brand ? { slug: f.brand } : undefined,
    tags: f.tag ? { some: { slug: f.tag } } : undefined,
    condition: f.condition,
    price: { gte: f.min, lte: f.max },
    OR: f.q
      ? [
          { title: { contains: f.q, mode: "insensitive" } },
          { description: { contains: f.q, mode: "insensitive" } },
          { brand: { name: { contains: f.q, mode: "insensitive" } } },
          { tags: { some: { name: { contains: f.q, mode: "insensitive" } } } },
        ]
      : undefined,
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] = [
    f.sort === "price-asc" ? { price: "asc" } : f.sort === "price-desc" ? { price: "desc" } : { createdAt: "desc" },
    { id: "asc" },
  ];
  const [items, total] = await Promise.all([
    db.product.findMany({ where, orderBy, select: cardSelect, skip: (f.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    db.product.count({ where }),
  ]);
  return { items, total, pages: Math.max(Math.ceil(total / PAGE_SIZE), 1) };
}

export const listCards = (where: Prisma.ProductWhereInput, take: number) =>
  db.product.findMany({
    where: { ...where, status: "AVAILABLE", seller: { suspended: false } },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: cardSelect,
    take,
  });

export const getFacets = async () => {
  const [categories, brands, tags] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.brand.findMany({ orderBy: { name: "asc" } }),
    db.tag.findMany({ orderBy: { name: "asc" } }),
  ]);
  return { categories, brands, tags };
};
