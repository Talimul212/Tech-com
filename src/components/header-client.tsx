"use client";

import { Menu, SunMoon, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

/** Clear over the home page photo, solid everywhere else and after scrolling. */
export function HeaderFrame({ children }: { children: React.ReactNode }) {
  const home = usePathname() === "/";
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 40);
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  const clear = home && !scrolled;
  return (
    <header className={`sticky top-0 z-40 transition-colors duration-300 ${clear ? "bg-transparent text-white" : "bg-bg text-ink shadow-[0_1px_0_var(--line)]"}`}>
      {children}
    </header>
  );
}

export function ThemeToggle({ className = "grid size-10 place-items-center rounded-full hover:bg-current/10" }: { className?: string }) {
  return (
    <button
      type="button"
      aria-label="Switch between light and dark"
      className={className}
      onClick={() => {
        const root = document.documentElement;
        const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
        root.dataset.theme = dark ? "light" : "dark";
        localStorage.setItem("theme", root.dataset.theme);
      }}
    >
      <SunMoon aria-hidden className="size-5" />
    </button>
  );
}

export function SignOut({ className, children = "Log out" }: { className?: string; children?: React.ReactNode }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        const { error } = await authClient.signOut();
        if (error) return void toast.error("Could not log out. Try again.");
        router.push("/login");
        router.refresh();
      }}
    >
      {children}
    </button>
  );
}

export function MobileMenu({ links, signedIn }: { links: { href: string; label: string }[]; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => void (document.body.style.overflow = "");
  }, [open]);
  return (
    <div className="lg:hidden">
      <button type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label="Open menu" className="grid size-11 place-items-center rounded-full hover:bg-current/10" onClick={() => setOpen(true)}>
        <Menu aria-hidden />
      </button>
      {open && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-night px-5 pb-8 text-white" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="flex h-18 shrink-0 items-center justify-between">
            <ThemeToggle />
            <button type="button" autoFocus aria-label="Close menu" className="grid size-11 place-items-center rounded-full hover:bg-white/10" onClick={() => setOpen(false)}><X aria-hidden /></button>
          </div>
          <form action="/products" role="search">
            <input name="q" type="search" aria-label="Search devices" placeholder="Search devices" className="h-12 w-full rounded-full bg-white/10 px-5 placeholder:text-white/70" />
          </form>
          <nav aria-label="Mobile" className="mt-6 flex flex-col" onClick={() => setOpen(false)}>
            {links.map((l) => <Link key={l.href} href={l.href} className="py-2.5 font-display text-3xl font-light tracking-tight">{l.label}</Link>)}
            {signedIn && <SignOut className="py-2.5 text-left font-display text-3xl font-light tracking-tight" />}
          </nav>
        </div>
      )}
    </div>
  );
}
