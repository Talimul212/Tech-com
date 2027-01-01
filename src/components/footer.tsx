import Link from "next/link";
import { ThemeToggle } from "./header-client";

const groups = [
  { title: "Shop", links: [["Laptops", "/products?category=laptops"], ["Phones", "/products?category=phones"], ["Tablets", "/products?category=tablets"], ["Watches", "/products?category=watches"], ["Audio", "/products?category=audio"]] },
  { title: "Sell", links: [["Create an account", "/signup"], ["List a device", "/dashboard/listings/new"], ["What it is worth", "/#worth"]] },
  { title: "Help", links: [["Guides", "/blog"], ["Contact", "/contact"]] },
];

export const Footer = () => (
  <footer className="overflow-hidden bg-night text-white">
    <div className="wrap grid gap-10 pt-20 pb-16 sm:grid-cols-[2fr_1fr_1fr_1fr]">
      <p className="max-w-sm font-display text-2xl leading-snug font-light">Used electronics, sold by the people who owned them.</p>
      {groups.map((g) => (
        <nav key={g.title} aria-label={g.title}>
          <p className="text-white/60">{g.title}</p>
          <ul className="mt-3 space-y-2">
            {g.links.map(([label, href]) => <li key={href}><Link href={href} className="hover:text-accent">{label}</Link></li>)}
          </ul>
        </nav>
      ))}
    </div>
    <div className="wrap flex items-center justify-between gap-4 text-sm text-white/60">
      <p>Portfolio project by Talimul. Listings are demo data. Photos from Unsplash.</p>
      <ThemeToggle className="grid size-11 shrink-0 place-items-center rounded-full text-white hover:bg-white/10" />
    </div>
    <p aria-hidden className="-mb-[0.22em] text-center font-display text-[23vw] leading-none font-medium tracking-[-0.06em] text-white/10 select-none">Tech.com</p>
  </footer>
);
