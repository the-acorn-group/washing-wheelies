import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { formatDate, inputClass, labelClass } from "@/lib/admin-ui";

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
};

// Owns the member list as well as the add/remove forms, so a change shows up
// immediately — the job revalidatePath("/admin/team") used to do.
//
// Both mutations go through the Better Auth browser client rather than an
// action: the admin plugin authorises them from the caller's own session, so
// there's nothing for us to re-check by hand.
export default function TeamPanel({
  initialMembers,
  currentUserId,
}: {
  initialMembers: TeamMember[];
  currentUserId: string;
}) {
  const [members, setMembers] = useState(initialMembers);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    if (!name || !email) {
      setAddError("Name and email are required.");
      return;
    }
    if (password.length < 8) {
      setAddError("Use a password of at least 8 characters.");
      return;
    }

    setAdding(true);
    setAddError(null);

    const { data: created, error } = await authClient.admin.createUser({
      name,
      email,
      password,
      role: "admin",
    });

    setAdding(false);
    if (error) {
      setAddError(error.message ?? "Couldn't create the account.");
      return;
    }

    const user = created?.user;
    if (user) {
      setMembers((current) => [
        ...current,
        {
          id: user.id,
          name: user.name,
          email: user.email,
          createdAt: new Date().toISOString(),
        },
      ]);
    }
    form.reset();
  }

  async function removeMember(id: string, name: string) {
    if (!confirm(`Remove ${name}'s access? This can't be undone.`)) return;

    setRemovingId(id);
    setRemoveError(null);

    const { error } = await authClient.admin.removeUser({ userId: id });

    setRemovingId(null);
    if (error) {
      setRemoveError(error.message ?? "Couldn't remove the account.");
      return;
    }
    setMembers((current) => current.filter((m) => m.id !== id));
  }

  return (
    <>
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
            {members.map((u) => (
              <tr key={u.id} className="border-b border-black/5 last:border-0">
                <td className="px-4 py-3 font-medium">
                  {u.name}
                  {u.id === currentUserId && (
                    <span className="ml-2 text-[12px] font-normal text-(--brand-forest-deep)/50">
                      (you)
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-(--brand-forest-deep)/80 break-all">{u.email}</td>
                <td className="px-4 py-3 text-(--brand-forest-deep)/60 hidden sm:table-cell">
                  {formatDate(u.createdAt)}
                </td>
                <td className="px-4 py-3 text-right">
                  {u.id !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => removeMember(u.id, u.name)}
                      disabled={removingId === u.id}
                      className="text-[13.5px] text-rose-700 hover:text-rose-900 underline disabled:opacity-60"
                    >
                      {removingId === u.id ? "Removing…" : "Remove"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {removeError && <p className="px-4 py-3 text-[13.5px] text-rose-700">{removeError}</p>}
      </div>

      <form onSubmit={addMember} className="rounded-md border border-black/10 bg-white p-5 space-y-4">
        <h2 className="font-semibold text-[16px]">Add a team member</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="member-name" className={labelClass}>
              Name
            </label>
            <input id="member-name" name="name" required className={inputClass} />
          </div>
          <div>
            <label htmlFor="member-email" className={labelClass}>
              Email
            </label>
            <input id="member-email" name="email" type="email" required className={inputClass} />
          </div>
          <div>
            <label htmlFor="member-password" className={labelClass}>
              Password
            </label>
            <input
              id="member-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={adding}
            aria-busy={adding}
            className="rounded-md bg-(--brand-forest-deep) text-white px-5 py-2.5 text-[14.5px] font-medium hover:bg-black disabled:opacity-60 transition-opacity"
          >
            {adding ? "Adding…" : "Add team member"}
          </button>
          {addError && <span className="text-[13.5px] text-rose-700">{addError}</span>}
        </div>
        <p className="text-[13px] text-(--brand-forest-deep)/60">
          Share the password with them privately — they can change it later via &ldquo;Forgot your
          password?&rdquo; on the login page.
        </p>
      </form>
    </>
  );
}
