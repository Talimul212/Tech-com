import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { guides } from "@/lib/guides";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);
  return guide ? { title: guide.title, description: guide.summary } : { title: "Guide not found" };
}

export default async function Guide({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);
  if (!guide) notFound();
  return (
    <article className="wrap max-w-4xl pt-12 pb-28">
      <h1 className="display font-light">{guide.title}</h1>
      <p className="mt-6 text-2xl text-muted">{guide.summary}</p>
      <Image src={guide.image} alt="" width={1200} height={900} priority className="mt-10 aspect-video w-full rounded-3xl object-cover" />
      {guide.body.map(([title, text]) => (
        <section key={title} className="mx-auto mt-12 max-w-2xl"><h2 className="text-3xl">{title}</h2><p className="mt-4 text-lg leading-relaxed">{text}</p></section>
      ))}
      <Link href="/products" className="btn btn-primary mx-auto mt-14 flex w-fit">Shop devices</Link>
    </article>
  );
}
