"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap py-24 text-center">
      <h1 className="display font-light">Something went wrong</h1>
      <p className="mt-4 text-muted">The page could not load. Your data is safe.</p>
      <button className="btn btn-primary mt-8" onClick={reset}>Try again</button>
    </div>
  );
}
