import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, adminConfigured, verifySessionToken } from "@/lib/admin-auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function AdminLogin() {
  const store = await cookies();
  if (verifySessionToken(store.get(ADMIN_COOKIE)?.value)) {
    redirect("/admin");
  }

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-sm px-5 pt-16 md:pt-28">
        <h1 className="text-[1.7rem] leading-tight font-semibold tracking-tight">Owner login</h1>

        {!adminConfigured() ? (
          <div className="mt-5 rounded-md border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 p-4 text-[14.5px] text-(--brand-forest-deep)/85">
            <p className="font-medium text-(--brand-forest-deep)">
              Admin login isn&rsquo;t set up yet.
            </p>
            <p className="mt-2">
              Set the <code className="font-mono text-[13px]">ADMIN_PASSWORD</code> environment
              variable (in Vercel, or <code className="font-mono text-[13px]">.env.local</code>{" "}
              locally) and redeploy.
            </p>
          </div>
        ) : (
          <LoginForm />
        )}
      </div>
    </main>
  );
}
