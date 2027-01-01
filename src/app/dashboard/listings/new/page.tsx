import { ListingForm } from "@/components/listing-form";
import { PageTitle } from "@/components/page-title";
import { requireRole } from "@/lib/session";

export default async function NewListing() {
  await requireRole("SELLER", "ADMIN");
  return <div className="max-w-3xl"><PageTitle title="List a device" /><div className="panel p-5 sm:p-8"><ListingForm /></div></div>;
}
