export const PageTitle = ({ title, text, children }: { title: string; text?: React.ReactNode; children?: React.ReactNode }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div><h1 className="text-4xl sm:text-5xl">{title}</h1>{text && <p className="mt-3 max-w-prose text-muted">{text}</p>}</div>
    {children}
  </div>
);
