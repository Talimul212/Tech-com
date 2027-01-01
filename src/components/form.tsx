"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useId, useTransition } from "react";
import { toast } from "sonner";
import type { State } from "@/actions/shop";

const Errors = createContext<NonNullable<State>["fields"]>(undefined);

/** Submits through onSubmit so React does not clear the fields when the server returns an error. */
export function ActionForm({ action, submit, children, className = "space-y-5" }: {
  action: (prev: State, form: FormData) => Promise<State>;
  submit: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, run, pending] = useActionState(action, null);
  if (state?.ok) return <p role="status" className="rounded-2xl bg-tag p-5 font-medium text-tag-ink">{state.ok}</p>;
  return (
    <form
      className={className}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => run(data));
      }}
    >
      <Errors value={state?.fields}>{children}</Errors>
      {state?.error && <p role="alert" className="font-medium text-danger">{state.error}</p>}
      <button className="btn btn-accent w-full" disabled={pending}>{pending ? "Please wait…" : submit}</button>
    </form>
  );
}

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  options?: { value: string; label: string }[];
  multiline?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">;

export function Field({ name, label, hint, options, multiline, ...rest }: FieldProps) {
  const error = useContext(Errors)?.[name]?.[0];
  const id = useId();
  const shared = {
    id,
    name,
    "aria-invalid": Boolean(error),
    "aria-describedby": error || hint ? `${id}-note` : undefined,
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>
      {options ? (
        <select {...shared} className="input" defaultValue={rest.defaultValue ?? ""}>
          <option value="" disabled>Choose one</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : multiline ? (
        <textarea {...shared} rows={5} placeholder={rest.placeholder} defaultValue={rest.defaultValue} className="input py-2.5" />
      ) : (
        <input {...shared} {...rest} className={`input ${rest.type === "file" ? "py-2" : ""}`} />
      )}
      {(error || hint) && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? "text-danger" : "text-muted"}`}>{error ?? hint}</p>
      )}
    </div>
  );
}

/** A button that runs a server action and shows its result. Pass `confirm` for anything hard to undo. */
export function ActionButton({ action, children, confirm, className = "btn btn-quiet btn-sm" }: {
  action: () => Promise<State>;
  children: React.ReactNode;
  confirm?: string;
  className?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          const result = await action();
          if (result?.error) toast.error(result.error);
          else if (result?.ok) toast.success(result.ok);
        });
      }}
    >
      {children}
    </button>
  );
}

export function Notice({ text }: { text: string }) {
  useEffect(() => {
    toast.success(text, { id: text });
    window.history.replaceState(null, "", window.location.pathname);
  }, [text]);
  return null;
}
