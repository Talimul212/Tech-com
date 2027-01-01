"use client";

import { Search, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Ctrl K or Cmd K opens it. Finds dashboard pages, and passes anything else to the shop search. */
export function JumpBox({ items }: { items: { href: string; label: string; icon: LucideIcon }[] }) {
  const box = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const [text, setText] = useState("");
  const query = text.trim();
  const found = items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()));
  const open = () => { setText(""); box.current?.showModal(); };

  useEffect(() => box.current?.close(), [path]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (box.current?.open) box.current.close();
      else { setText(""); box.current?.showModal(); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const row = "flex min-h-12 items-center gap-3 rounded-xl px-3 hover:bg-white/10 focus-visible:bg-white/10";
  return (
    <>
      <button type="button" onClick={open} className="ml-auto grid size-12 shrink-0 place-items-center rounded-full bg-surface text-muted hover:text-ink sm:mr-auto sm:ml-0 sm:flex sm:w-72 sm:gap-3 sm:px-5">
        <Search aria-hidden className="size-5" /><span className="sr-only sm:not-sr-only">Find a page or device</span><kbd aria-hidden className="ml-auto hidden font-sans text-xs sm:inline">Ctrl K</kbd>
      </button>
      <dialog ref={box} aria-label="Find a page or device" className="mx-auto mt-[14vh] w-[min(34rem,92vw)] rounded-3xl bg-slab p-3 text-white backdrop:bg-black/60" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        {/* Enter opens the first page that matches, otherwise it searches the shop. */}
        <form action="/products" onSubmit={(e) => { if (query && found[0]) { e.preventDefault(); box.current?.querySelector<HTMLAnchorElement>("li a")?.click(); } }}>
          <input name="q" autoFocus autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} aria-label="Page or device" placeholder="Orders, payments, iPhone" className="h-14 w-full rounded-2xl bg-white/10 px-5 text-lg outline-none placeholder:text-white/60 focus-visible:ring-2 focus-visible:ring-accent" />
        </form>
        <ul className="mt-2">
          {found.map(({ href, label, icon: Icon }) => <li key={href}><Link href={href} onClick={() => box.current?.close()} className={row}><Icon aria-hidden className="size-5" />{label}</Link></li>)}
          {query && <li><Link href={`/products?q=${encodeURIComponent(query)}`} className={row}><Search aria-hidden className="size-5" />Search the shop for “{query}”</Link></li>}
        </ul>
      </dialog>
    </>
  );
}
