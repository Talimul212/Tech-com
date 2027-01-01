"use client";

import { Banknote, Flag, Heart, LayoutGrid, LogOut, MoreHorizontal, Package, ShoppingBag, Store, TrendingUp, Users, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { becomeSeller } from "@/actions/shop";
import { ActionButton } from "./form";
import { SignOut, ThemeToggle } from "./header-client";
import { JumpBox } from "./jump-box";
import { Logo } from "./logo";
import { SkipLink } from "./skip-link";

type Role = "BUYER" | "SELLER" | "ADMIN";
type Item = { href: string; label: string; icon: LucideIcon; roles?: Role[] };

const groups: { title: string; items: Item[] }[] = [
  {
    title: "You",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutGrid },
      { href: "/dashboard/orders", label: "Orders", icon: ShoppingBag },
      { href: "/dashboard/saved", label: "Saved", icon: Heart },
    ],
  },
  {
    title: "Selling",
    items: [
      { href: "/dashboard/listings", label: "Listings", icon: Package, roles: ["SELLER", "ADMIN"] },
      { href: "/dashboard/sales", label: "Sales", icon: TrendingUp, roles: ["SELLER", "ADMIN"] },
    ],
  },
  {
    title: "Admin",
    items: [
      { href: "/dashboard/payments", label: "Payments", icon: Banknote, roles: ["ADMIN"] },
      { href: "/dashboard/reports", label: "Reports", icon: Flag, roles: ["ADMIN"] },
      { href: "/dashboard/users", label: "Users", icon: Users, roles: ["ADMIN"] },
    ],
  },
];

export function DashFrame({ user, children }: { user: { name: string; email: string; role: Role }; children: React.ReactNode }) {
  const path = usePathname();
  const more = useRef<HTMLDialogElement>(null);
  useEffect(() => more.current?.close(), [path]);

  const visible = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || i.roles.includes(user.role)) }))
    .filter((g) => g.items.length);
  const on = (href: string) => (href === "/dashboard" ? path === href : path.startsWith(href));
  const all = visible.flatMap((g) => g.items);

  const menu = (
    <>
      <nav aria-label="Dashboard" className="space-y-7">
        {visible.map((g) => (
          <div key={g.title}>
            <p data-name className="px-3 text-sm whitespace-nowrap text-white/60">{g.title}</p>
            <ul className="mt-2 space-y-1">
              {g.items.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} aria-current={on(href) ? "page" : undefined}
                    className="flex h-11 items-center gap-3 rounded-xl px-3 text-white/80 transition-colors hover:bg-white/10 hover:text-white aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-on-accent">
                    <Icon aria-hidden className="size-5 shrink-0" /> <span data-name>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-auto pt-8">
        {user.role === "BUYER" && (
          <div data-name className="mb-4 w-58 rounded-2xl bg-white/10 p-4">
            <p>Have a device you no longer use?</p>
            <ActionButton action={becomeSeller} className="btn btn-accent btn-sm mt-3">Start selling</ActionButton>
          </div>
        )}
        <div className="flex items-center gap-3 w-58 border-t border-white/10 pt-4">
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-white font-medium text-night">{user.name[0]?.toUpperCase()}</span>
          <div data-name className="min-w-0 flex-1"><p className="truncate">{user.name}</p><p className="truncate text-sm text-white/60">{user.email}</p></div>
          <span data-name><SignOut className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-white/10"><LogOut aria-hidden className="size-5" /><span className="sr-only">Log out</span></SignOut></span>
        </div>
      </div>
    </>
  );

  return (
    <div className="app min-h-dvh">
      <SkipLink />
      {/* A slim rail; pointing at it or tabbing into it opens the names over the page. */}
      <aside className="group/rail fixed inset-y-4 left-4 z-40 hidden w-18 flex-col overflow-x-hidden overflow-y-auto rounded-[1.75rem] bg-slab p-3 text-white transition-[width] duration-300 ease-out [scrollbar-width:none] hover:w-64 focus-within:w-64 lg:flex [&_[data-name]]:opacity-0 [&_[data-name]]:transition-opacity hover:[&_[data-name]]:opacity-100 focus-within:[&_[data-name]]:opacity-100">
        <Logo className="mb-6 w-52 px-2.5 pt-3" />
        {menu}
      </aside>

      <div className="min-w-0 pb-24 lg:pb-0 lg:pl-26">
        <header className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
          <Logo className="lg:hidden" />
          <JumpBox items={all} />
          <div className="flex items-center gap-1 rounded-full bg-surface p-1">
            <ThemeToggle />
            <Link href="/" className="btn btn-sm hover:bg-bg"><Store aria-hidden className="size-4" /><span className="max-sm:sr-only">View shop</span></Link>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-7xl px-4 pt-4 pb-16 sm:px-8">{children}</main>
      </div>

      <nav aria-label="Dashboard shortcuts" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 rounded-t-3xl bg-slab px-2 pb-[env(safe-area-inset-bottom)] text-white lg:hidden">
        {all.slice(0, 3).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={on(href) ? "page" : undefined} className="flex h-16 flex-col items-center justify-center gap-1 text-xs text-white/70 aria-[current=page]:text-accent"><Icon aria-hidden className="size-5" />{label}</Link>
        ))}
        <button type="button" className="flex h-16 flex-col items-center justify-center gap-1 text-xs text-white/70" onClick={() => more.current?.showModal()}><MoreHorizontal aria-hidden className="size-5" />More</button>
      </nav>
      <dialog ref={more} aria-label="Dashboard menu" className="m-0 ml-auto h-dvh max-h-none w-80 max-w-[88vw] bg-slab p-4 text-white backdrop:bg-black/60" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="flex min-h-full flex-col">
          <button type="button" aria-label="Close menu" className="mb-4 ml-auto grid size-11 place-items-center rounded-full hover:bg-white/10" onClick={() => more.current?.close()}><X aria-hidden /></button>
          {menu}
        </div>
      </dialog>
    </div>
  );
}
