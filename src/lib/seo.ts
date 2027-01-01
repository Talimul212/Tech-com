import type { Metadata } from "next";
import { siteUrl } from "./site";

export const SITE_NAME = "Tech.com";

type Page = { title: string; description: string; path: string; image?: string; type?: "website" | "article"; index?: boolean };

/** One title, description and address for search results, link previews and the canonical tag. */
export function seo({ title, description, path, image, type = "website", index = true }: Page): Metadata {
  const images = [image ? { url: image, alt: title } : { url: "/images/og.jpg", width: 1200, height: 630, alt: SITE_NAME }];
  return {
    title, description,
    alternates: { canonical: path },
    openGraph: { type, siteName: SITE_NAME, locale: "en_US", url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
    ...(!index && { robots: { index: false, follow: true } }),
  };
}

/** Cuts at a word, so search results do not end in half of one. */
export function shorten(text: string, max = 155) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).replace(/[\s,.;:]+\S*$/, "")}…`;
}

export const absolute = (path: string) => new URL(path, siteUrl).href;

export const breadcrumbs = (items: [name: string, path: string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(path) })),
});
