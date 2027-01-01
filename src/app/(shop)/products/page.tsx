import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { FilterBar } from "@/components/filter-bar";
import { ProductGrid } from "@/components/product-card";
import { CONDITIONS } from "@/lib/format";
import { releaseExpiredOrders } from "@/lib/payments";
import { seo } from "@/lib/seo";
import { getFacets, parseFilters, searchProducts } from "@/lib/products";

/** Plain category and page views are for search engines. Searches and filter mixes are endless, so those stay out. */
export async function generateMetadata({ searchParams }: PageProps<"/products">): Promise<Metadata> {
  const { category, page, sort, ...rest } = parseFilters(await searchParams);
  const name = category && (await getFacets()).categories.find((c) => c.slug === category)?.name;
  const filtered = Boolean(sort) || Object.values(rest).some((v) => v !== undefined) || Boolean(category && !name);
  const query = new URLSearchParams({ ...(name && { category }), ...(page > 1 && { page: String(page) }) });
  const what = name ? `used ${name.toLowerCase()}` : "used laptops, phones and more";
  return seo({
    title: `${name ? `Used ${name}` : "Used Devices"} for Sale in Bangladesh${page > 1 ? `, Page ${page}` : ""}`,
    description: `Compare ${what} for sale in Bangladesh by price, brand and condition grade. Pay by bKash, card or cash on delivery.`,
    path: query.size ? `/products?${query}` : "/products",
    index: !filtered,
  });
}

export default async function Products({ searchParams }: PageProps<"/products">) {
  const filters = parseFilters(await searchParams);
  const [{ items, total, pages }, { categories, brands, tags }] = await Promise.all([searchProducts(filters), getFacets()]);
  after(releaseExpiredOrders);

  const href = (patch: Record<string, string | number | undefined>) => {
    const merged = { ...filters, page: undefined, ...patch };
    const query = new URLSearchParams(Object.entries(merged).flatMap(([k, v]) => (v === undefined || v === "" ? [] : [[k, String(v)]])));
    return query.size ? `/products?${query}` : "/products";
  };
  const active = Object.entries(filters).filter(([k, v]) => k !== "page" && k !== "sort" && v !== undefined).length;
  const heading = filters.q ? `“${filters.q}”` : (categories.find((c) => c.slug === filters.category)?.name ?? "Everything on sale");

  return (
    <div className="wrap pt-12 pb-28">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h1 className="display font-light">{heading}</h1>
        <p className="pb-2 text-lg text-muted">{total} {total === 1 ? "device" : "devices"}</p>
      </div>

      <nav aria-label="Categories" className="mt-8 flex gap-6 overflow-x-auto border-b border-line text-lg">
        {[{ slug: undefined, name: "All" }, ...categories].map((c) => (
          <Link key={c.name} href={href({ category: c.slug })} aria-current={c.slug === filters.category ? "page" : undefined}
            className="-mb-px border-b-2 border-transparent pb-3 whitespace-nowrap text-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-ink">{c.name}</Link>
        ))}
      </nav>
      <div className="mt-5">
        {/* Keyed by address so the controls follow the browser's back button. */}
        <FilterBar
          key={href({})} values={{ ...filters }} active={active}
          selects={[
            { name: "brand", label: "Brand", options: brands.map((b) => ({ value: b.slug, label: b.name })) },
            { name: "condition", label: "Grade", options: Object.entries(CONDITIONS).map(([value, c]) => ({ value, label: `${c.grade}, ${c.label.toLowerCase()}` })) },
            { name: "sort", label: "Newest first", options: [{ value: "price-asc", label: "Lowest price" }, { value: "price-desc", label: "Highest price" }] },
          ]}
        />
      </div>
      <nav aria-label="Tags" className="mt-3 flex gap-2 overflow-x-auto py-1 sm:flex-wrap">
        {tags.map((t) => {
          const on = t.slug === filters.tag;
          return <Link key={t.id} href={href({ tag: on ? undefined : t.slug })} aria-current={on || undefined} className="chip">{t.name}</Link>;
        })}
      </nav>

      <div className="mt-10">
        {items.length ? <ProductGrid products={items} /> : (
          <div className="panel px-6 py-20 text-center">
            <h2 className="text-3xl">Nothing matches yet</h2>
            <p className="mt-3 text-muted">Try a wider price range or fewer filters.</p>
            <Link href="/products" className="btn btn-primary mt-6">Show everything</Link>
          </div>
        )}
      </div>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-16 flex items-center justify-center gap-5">
          {filters.page > 1 && <Link className="btn btn-quiet" href={href({ page: filters.page - 1 })}>Previous</Link>}
          <span className="text-muted">Page {filters.page} of {pages}</span>
          {filters.page < pages && <Link className="btn btn-primary" href={href({ page: filters.page + 1 })}>Next</Link>}
        </nav>
      )}
    </div>
  );
}
