import { createListing, updateListing } from "@/actions/shop";
import { ActionForm, Field } from "@/components/form";
import type { Product } from "@/generated/prisma/client";
import { CONDITIONS } from "@/lib/format";
import { getFacets } from "@/lib/products";

export async function ListingForm({ product: p }: { product?: Product & { tags: { id: string }[] } }) {
  const { categories, brands, tags } = await getFacets();
  const options = (rows: { id: string; name: string }[]) => rows.map((r) => ({ value: r.id, label: r.name }));
  const specs = (p?.specs ?? {}) as Record<string, string>;
  return (
    <ActionForm
      action={p ? updateListing : createListing}
      submit={p ? "Save changes" : "Put on sale"}
      className="grid gap-5 sm:grid-cols-2 [&>button]:col-span-full [&>p]:col-span-full"
    >
      {p && <input type="hidden" name="listingId" value={p.id} />}
      <div className="sm:col-span-2"><Field name="title" label="Title" placeholder="Dell XPS 13, 16 GB, 512 GB" maxLength={90} defaultValue={p?.title} /></div>
      <Field name="categoryId" label="Category" options={options(categories)} defaultValue={p?.categoryId} />
      <Field name="brandId" label="Brand" options={options(brands)} defaultValue={p?.brandId} />
      <Field name="condition" label="Condition" defaultValue={p?.condition} options={Object.entries(CONDITIONS).map(([value, c]) => ({ value, label: `Grade ${c.grade}, ${c.label.toLowerCase()}` }))} />
      <Field name="purchasedAt" label="When you bought it" type="date" defaultValue={p?.purchasedAt?.toISOString().slice(0, 10)} />
      <Field name="price" label="Your price (৳)" type="number" min={100} inputMode="numeric" defaultValue={p?.price} />
      <Field name="originalPrice" label="Price when new (৳)" type="number" min={100} inputMode="numeric" defaultValue={p?.originalPrice} />
      <Field name="location" label="Location" placeholder="Dhanmondi, Dhaka" defaultValue={p?.location} />
      <Field name="image" label={p ? "New photo" : "Photo"} type="file" accept="image/jpeg,image/png,image/webp" hint={p ? "Leave empty to keep the current photo." : "JPG, PNG or WebP, up to 4 MB."} />
      <div className="sm:col-span-2"><Field name="description" label="Description" multiline placeholder="Battery health, marks or faults, and what is in the box" defaultValue={p?.description} /></div>
      <fieldset className="grid gap-5 sm:col-span-2 sm:grid-cols-2">
        <legend className="mb-3 font-display text-lg font-bold">Specifications, if they apply</legend>
        {[["Processor", "Core i5, 10th gen"], ["Memory", "16 GB"], ["Storage", "512 GB SSD"], ["Display", "14-inch Full HD"], ["Battery", "88% health"]].map(([name, example]) => (
          <Field key={name} name={`spec-${name}`} label={name} placeholder={example} maxLength={60} defaultValue={specs[name]} />
        ))}
      </fieldset>
      <fieldset className="sm:col-span-2">
        <legend className="mb-2 font-medium">Tags, up to 5</legend>
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <label key={t.id} className="chip gap-2 has-checked:border-ink">
              <input type="checkbox" name="tags" value={t.id} defaultChecked={p?.tags.some((x) => x.id === t.id)} className="accent-brand" />{t.name}
            </label>
          ))}
        </div>
      </fieldset>
    </ActionForm>
  );
}
