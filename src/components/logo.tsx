import Link from "next/link";

export const Logo = ({ className = "" }: { className?: string }) => (
  <Link href="/" aria-label="Tech.com home" className={`inline-flex items-center gap-2 font-display text-xl font-semibold tracking-tight ${className}`}>
    {/* A laptop hinge, half open. */}
    <svg viewBox="0 0 28 24" aria-hidden className="h-6 w-7">
      <path d="M3 18 7 3l17 4.500-3 10.500z" fill="var(--accent)" />
      <path d="M1 19.500h26v2.500H1z" fill="currentColor" />
    </svg>
    <span data-name>Tech.com</span>
  </Link>
);
