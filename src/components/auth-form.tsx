"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { becomeSeller } from "@/actions/shop";
import { authClient } from "@/lib/auth-client";
import { Field } from "./form";

export function AuthForm({ mode, next, google }: { mode: "login" | "signup"; next: string; google: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const signup = mode === "signup";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    setError("");
    setPending(true);
    try {
      const { error } = signup
        ? await authClient.signUp.email({ name: String(form.get("name")).trim(), email, password })
        : await authClient.signIn.email({ email, password });
      if (error) {
        setError(error.status === 429 ? "Too many attempts. Wait a minute and try again." : error.message || "Something went wrong. Try again.");
        return;
      }
      if (signup && form.get("seller")) await becomeSeller();
      router.push(next);
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <h1 className="text-5xl">{signup ? "Create your account" : "Welcome back"}</h1>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {signup && <Field name="name" label="Name" autoComplete="name" required minLength={2} maxLength={80} />}
        <Field name="email" label="Email" type="email" autoComplete="email" required />
        <Field
          name="password" label="Password" type="password" required minLength={8} maxLength={128}
          autoComplete={signup ? "new-password" : "current-password"} hint={signup ? "At least 8 characters." : undefined}
        />
        {signup && (
          <label className="flex items-center gap-3">
            <input type="checkbox" name="seller" className="size-5 accent-brand" /> I also want to sell devices
          </label>
        )}
        {error && <p role="alert" className="font-medium text-danger">{error}</p>}
        <button className="btn btn-accent w-full" disabled={pending}>
          {pending ? "Please wait…" : signup ? "Create account" : "Log in"}
        </button>
      </form>
      {google && (
        <button
          type="button"
          className="btn btn-quiet mt-3 w-full"
          onClick={() => authClient.signIn.social({ provider: "google", callbackURL: next })}
        >
          Continue with Google
        </button>
      )}
      <p className="mt-6 text-muted">
        {signup ? "Already have an account? " : "New to Tech.com? "}
        <Link className="font-semibold text-brand underline" href={`${signup ? "/login" : "/signup"}?next=${encodeURIComponent(next)}`}>
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
