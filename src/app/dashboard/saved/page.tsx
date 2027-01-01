import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { ProductGrid } from "@/components/product-card";
import { listCards } from "@/lib/products";
import { requireUser } from "@/lib/session";

export default async function Saved() {
  const user = await requireUser();
  const products = await listCards({ savedBy: { some: { userId: user.id } } }, 60);
  return (
    <>
      <PageTitle title="Saved" />
      <div>
        {products.length ? <ProductGrid products={products} narrow /> : (
          <div className="panel p-6"><p className="text-muted">Nothing saved that is still on sale.</p><Link href="/products" className="btn btn-primary mt-4">Shop devices</Link></div>
        )}
      </div>
    </>
  );
}
