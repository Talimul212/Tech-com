import Link from "next/link";
import { resolveReport } from "@/actions/shop";
import { ActionButton } from "@/components/form";
import { PageTitle } from "@/components/page-title";
import { db } from "@/lib/db";
import { shortDate } from "@/lib/format";
import { requireRole } from "@/lib/session";

export default async function Reports() {
  await requireRole("ADMIN");
  const reports = await db.report.findMany({
    orderBy: { createdAt: "desc" }, take: 100,
    include: { user: { select: { name: true } }, product: { select: { title: true, slug: true, seller: { select: { name: true } } } } },
  });
  return (
    <>
      <PageTitle title="Reports" />
      {reports.length ? (
        <ul className="panel divide-y divide-line">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="max-w-xl">
                <h2 className="font-sans text-lg tracking-normal"><Link href={`/products/${r.product.slug}`} className="hover:text-brand">{r.product.title}</Link></h2>
                <p className="mt-1">{r.reason}</p>
                <p className="mt-1 text-sm text-muted">Reported by {r.user.name} on {shortDate(r.createdAt)}. Seller: {r.product.seller.name}.</p>
              </div>
              <div className="flex gap-2">
                <ActionButton action={resolveReport.bind(null, r.id, "dismiss")}>Dismiss</ActionButton>
                <ActionButton action={resolveReport.bind(null, r.id, "remove")} confirm="Remove this listing from the shop?" className="btn btn-primary btn-sm">Remove listing</ActionButton>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="panel p-6 text-muted">No open reports.</p>}
    </>
  );
}
