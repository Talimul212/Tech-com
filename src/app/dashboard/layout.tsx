import type { Metadata } from "next";
import { DashFrame } from "@/components/dash-frame";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <DashFrame user={{ name: user.name, email: user.email, role: user.role }}>{children}</DashFrame>;
}
