import Image from "next/image";
import Link from "next/link";
import { toggleAdvertised, toggleHidden } from "@/actions/shop";
import { ActionButton, Notice } from "@/components/form";
import { PageTitle } from "@/components/page-title";
import { db } from "@/lib/db";
import { CONDITIONS, taka } from "@/lib/format";
import { requireRole } from "@/lib/session";

const STATUS = { AVAILABLE: "On sale", RESERVED: "Reserved", SOLD: "Sold", HIDDEN: "Hidden", REMOVED: "Removed by admin" };

export default async function Listings({ searchParams }: PageProps<"/dashboard/listings">) {
  const user = await requireRole("SELLER", "ADMIN");
  const { added, saved } = await searchParams;
  const products = await db.product.findMany({ where: { sellerId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      {added && <Notice text="Your device is on sale." />}
      {saved && <Notice text="Changes saved." />}
      <PageTitle title="Listings"><Link href="/dashboard/listings/new" className="btn btn-accent">List a device</Link></PageTitle>
      {products.length ? (
        <ul className="panel divide-y divide-line">
          {products.map((p) => (
            <li key={p.id} className="grid grid-cols-[5rem_1fr] items-center gap-4 px-5 py-4 sm:grid-cols-[6rem_1fr_auto]">
              <Image src={p.image} alt="" width={192} height={144} className="aspect-4/3 w-full rounded-lg object-cover" />
              <div>
                <h2 className="font-sans text-lg tracking-normal"><Link href={`/products/${p.slug}`} className="hover:text-brand">{p.title}</Link></h2>
                <p className="mt-1 text-sm text-muted">{taka(p.price)}, grade {CONDITIONS[p.condition].grade}. {STATUS[p.status]}{p.advertised && p.status === "AVAILABLE" ? ", advertised" : ""}.</p>
              </div>
              <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
                {(p.status === "AVAILABLE" || p.status === "HIDDEN") && <Link href={`/dashboard/listings/${p.id}`} className="btn btn-quiet btn-sm">Edit</Link>}
                {p.status === "AVAILABLE" && <ActionButton action={toggleAdvertised.bind(null, p.id)}>{p.advertised ? "Stop advertising" : "Advertise"}</ActionButton>}
                {(p.status === "AVAILABLE" || p.status === "HIDDEN") && <ActionButton action={toggleHidden.bind(null, p.id)}>{p.status === "HIDDEN" ? "Show" : "Hide"}</ActionButton>}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="panel p-6 text-muted">You have no listings yet. Add your first device to start selling.</p>}
    </>
  );
}
