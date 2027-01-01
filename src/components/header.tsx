import { Search } from "lucide-react";
import Link from "next/link";
import { getUser } from "@/lib/session";
import { HeaderFrame, MobileMenu } from "./header-client";
import { Logo } from "./logo";

const links = [
  { href: "/products?category=laptops", label: "Laptops" },
  { href: "/products?category=phones", label: "Phones" },
  { href: "/products?category=tablets", label: "Tablets" },
  { href: "/products?category=watches", label: "Watches" },
  { href: "/products?category=audio", label: "Audio" },
  { href: "/blog", label: "Guides" },
];

export async function Header() {
  const user = await getUser();
  return (
    <HeaderFrame>
      <div className="wrap flex h-18 items-center gap-8">
        <Logo />
        <nav aria-label="Main" className="hidden gap-6 text-[0.95rem] lg:flex">
          {links.map((l) => <Link key={l.href} href={l.href} className="py-2 opacity-80 transition-opacity hover:opacity-100">{l.label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <form action="/products" role="search" className="relative hidden md:block">
            <Search aria-hidden className="absolute top-2.5 left-3.5 size-4.5 opacity-70" />
            <input
              name="q" type="search" aria-label="Search devices" placeholder="Search"
              className="h-10 w-36 rounded-full bg-current/10 pr-3 pl-10 text-[0.95rem] transition-[width] placeholder:text-current placeholder:opacity-70 focus:w-60"
            />
          </form>
          <Link href={user ? "/dashboard" : "/login"} className="hidden h-10 items-center rounded-full px-4 text-[0.95rem] hover:bg-current/10 sm:inline-flex">
            {user ? "Dashboard" : "Log in"}
          </Link>
          <Link href="/dashboard/listings/new" className="hidden h-10 items-center rounded-full bg-accent px-5 text-[0.95rem] font-medium text-on-accent hover:brightness-110 sm:inline-flex">Sell</Link>
          <MobileMenu
            links={[...links, { href: "/dashboard/listings/new", label: "Sell a device" }, user ? { href: "/dashboard", label: "Dashboard" } : { href: "/login", label: "Log in" }]}
            signedIn={Boolean(user)}
          />
        </div>
      </div>
    </HeaderFrame>
  );
}
