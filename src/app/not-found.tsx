import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[75dvh] place-content-center justify-items-center px-4 py-24 text-center">
      <h1 className="display font-light">This page is not here</h1>
      <p className="mt-4 text-muted">The listing may have been removed by its seller.</p>
      <Link href="/products" className="btn btn-primary mt-8">Shop devices</Link>
    </div>
  );
}
