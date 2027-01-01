import { notFound } from "next/navigation";
import { ListingForm } from "@/components/listing-form";
import { PageTitle } from "@/components/page-title";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";

export default async function EditListing({ params }: PageProps<"/dashboard/listings/[id]">) {
  const user = await requireRole("SELLER", "ADMIN");
  const product = await db.product.findFirst({
    where: { id: (await params).id, sellerId: user.id, status: { in: ["AVAILABLE", "HIDDEN"] } },
    include: { tags: { select: { id: true } } },
  });
  if (!product) notFound();
  return <div className="max-w-3xl"><PageTitle title="Edit listing" /><div className="panel p-5 sm:p-8"><ListingForm product={product} /></div></div>;
}
