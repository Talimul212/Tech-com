import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { googleEnabled } from "@/lib/auth";
import { getUser, safeNext } from "@/lib/session";

export const metadata: Metadata = { title: "Sign up", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return <AuthForm mode="signup" next={next} google={googleEnabled} />;
}
