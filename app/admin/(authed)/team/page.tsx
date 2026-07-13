import { listAdminUsers, requireAdminSession } from "@/lib/auth";
import { formatDate } from "@/lib/admin-ui";
import { AddMemberForm, RemoveMemberButton } from "./team-forms";
import { PushToggle } from "../_components/push-toggle";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const session = await requireAdminSession();
  const users = await listAdminUsers();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[1.5rem] leading-tight font-semibold tracking-tight">Team</h1>
        <p className="mt-1.5 text-[14.5px] text-(--brand-forest-deep)/70">
          Everyone here can log in to the admin and manage customers.
        </p>
      </div>

      <div className="rounded-md border border-black/10 bg-white overflow-hidden">
        <table className="w-full text-[14px]">
          <thead>
            <tr className="border-b border-black/10 text-left text-[12.5px] uppercase tracking-wider text-(--brand-forest-deep)/60">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium hidden sm:table-cell">Added</th>
              <th className="px-4 py-3 font-medium sr-only">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-black/5 last:border-0">
                <td className="px-4 py-3 font-medium">
                  {u.name}
                  {u.id === session.user.id && (
                    <span className="ml-2 text-[12px] font-normal text-(--brand-forest-deep)/50">
                      (you)
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-(--brand-forest-deep)/80 break-all">{u.email}</td>
                <td className="px-4 py-3 text-(--brand-forest-deep)/60 hidden sm:table-cell">
                  {formatDate(u.createdAt.toISOString())}
                </td>
                <td className="px-4 py-3 text-right">
                  {u.id !== session.user.id && <RemoveMemberButton userId={u.id} name={u.name} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AddMemberForm />

      <PushToggle />
    </div>
  );
}
