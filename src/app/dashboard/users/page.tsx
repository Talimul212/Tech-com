import Link from "next/link";
import { setRole, toggleSuspended } from "@/actions/shop";
import { ActionButton } from "@/components/form";
import { PageTitle } from "@/components/page-title";
import { db } from "@/lib/db";
import { shortDate } from "@/lib/format";
import { requireRole } from "@/lib/session";

const ROLES = ["BUYER", "SELLER", "ADMIN"] as const;
const LABEL = { BUYER: "Buyer", SELLER: "Seller", ADMIN: "Admin" };

export default async function Users({ searchParams }: PageProps<"/dashboard/users">) {
  const admin = await requireRole("ADMIN");
  const query = await searchParams;
  const role = ROLES.find((r) => r === query.role);
  const users = await db.user.findMany({
    where: { role }, orderBy: { createdAt: "desc" }, take: 200,
    select: { id: true, name: true, email: true, role: true, suspended: true, createdAt: true },
  });
  return (
    <>
      <PageTitle title="Users" />
      <nav aria-label="Filter by role" className="flex flex-wrap gap-2">
        <Link href="/dashboard/users" aria-current={!role || undefined} className="chip">Everyone</Link>
        {ROLES.map((r) => <Link key={r} href={`/dashboard/users?role=${r}`} aria-current={r === role || undefined} className="chip">{LABEL[r]}s</Link>)}
      </nav>
      <div className="panel relative mt-5 overflow-x-auto">
        <table className="table">
          <thead><tr><th>Name</th><th>Role</th><th>Joined</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td><p className="font-semibold">{u.name}</p><p className="text-muted">{u.email}</p></td>
                <td>{LABEL[u.role]}{u.suspended && <span className="text-danger">, suspended</span>}</td>
                <td className="whitespace-nowrap">{shortDate(u.createdAt)}</td>
                <td>
                  {u.id !== admin.id && (
                    <div className="flex justify-end gap-2">
                      {u.role === "ADMIN"
                        ? <ActionButton action={setRole.bind(null, u.id, "SELLER")} confirm={`Remove admin access from ${u.name}?`}>Remove admin</ActionButton>
                        : <ActionButton action={setRole.bind(null, u.id, "ADMIN")} confirm={`Give ${u.name} full admin access?`}>Make admin</ActionButton>}
                      <ActionButton action={toggleSuspended.bind(null, u.id)} confirm={u.suspended ? undefined : `Suspend ${u.name}? Their listings will be hidden.`}>{u.suspended ? "Restore" : "Suspend"}</ActionButton>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
