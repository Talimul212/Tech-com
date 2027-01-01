import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { placeOrder } from "@/actions/shop";
import { ActionForm, Field } from "@/components/form";
import { PayOptions } from "@/components/pay-options";
import { GradeTag } from "@/components/product-card";
import { db } from "@/lib/db";
import { taka } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { availableGateways, sandboxMode } from "@/lib/payments";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function Checkout({ params }: PageProps<"/checkout/[slug]">) {
  const { slug } = await params;
  const user = await requireUser(`/checkout/${encodeURIComponent(slug)}`);
  const p = await db.product.findUnique({ where: { slug }, include: { seller: { select: { name: true } } } });
  if (!p || p.status !== "AVAILABLE" || p.sellerId === user.id) redirect(`/products/${encodeURIComponent(slug)}`);

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-10 sm:px-8 md:grid-cols-[1.3fr_1fr] lg:gap-20 lg:py-16">
      <div>
        <h1 className="mb-10 text-5xl font-light">Where should it go?</h1>
        <ActionForm action={placeOrder} submit={`Place order for ${taka(p.price)}`} className="space-y-6">
          <input type="hidden" name="productId" value={p.id} />
          <input type="hidden" name="seenPrice" value={p.price} />
          <Field name="phone" label="Mobile number" type="tel" autoComplete="tel" placeholder="01712345678" />
          <Field name="address" label="Delivery address" multiline placeholder="House, road, area, city" />
          <div className="pt-4"><PayOptions gateways={availableGateways(p.price)} cod testMode={sandboxMode} /></div>
        </ActionForm>
      </div>
      <aside className="order-first overflow-hidden rounded-3xl bg-slab text-white md:sticky md:top-8 md:order-none">
        <div className="relative aspect-5/2 md:aspect-4/3"><Image src={p.image} alt="" fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" /><div className="absolute top-4 left-4"><GradeTag condition={p.condition} /></div></div>
        <div className="p-6">
          <h2 className="text-2xl">{p.title}</h2>
          <p className="mt-2 text-white/70">Sold by {p.seller.name}</p>
          <p className="mt-6 flex items-baseline justify-between border-t border-white/15 pt-5"><span className="text-white/70">You pay</span><span className="text-3xl">{taka(p.price)}</span></p>
        </div>
      </aside>
    </div>
  );
}
