import { Lock } from "lucide-react";
import { Logo } from "@/components/logo";

/** No menus or footer: nothing here leads away from finishing the order. */
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-line">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-8">
          <Logo />
          <p className="flex items-center gap-2 text-sm text-muted"><Lock aria-hidden className="size-4" /> Checkout</p>
        </div>
      </header>
      <main id="main">{children}</main>
    </div>
  );
}
