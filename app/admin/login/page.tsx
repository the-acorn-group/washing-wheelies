import Link from "next/link";
import { redirect } from "next/navigation";
import { authConfigured, countAdminUsers, getAdminSession } from "@/lib/auth";
import { LoginForm, SetupForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  if (await getAdminSession()) {
    redirect("/admin");
  }
  const { reset } = await searchParams;

  const mode = !authConfigured()
    ? "unconfigured"
    : (await countAdminUsers()) === 0
      ? "setup"
      : "login";

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-sm px-5 pt-16 md:pt-28">
        <h1 className="text-[1.7rem] leading-tight font-semibold tracking-tight">
          {mode === "setup" ? "Set up your account" : "Team login"}
        </h1>

        {mode === "unconfigured" && (
          <div className="mt-5 rounded-md border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 p-4 text-[14.5px] text-(--brand-forest-deep)/85">
            <p className="font-medium text-(--brand-forest-deep)">
              Admin login isn&rsquo;t set up yet.
            </p>
            <p className="mt-2">
              Set the <code className="font-mono text-[13px]">DATABASE_URL</code> and{" "}
              <code className="font-mono text-[13px]">BETTER_AUTH_SECRET</code> environment
              variables (in Vercel, or <code className="font-mono text-[13px]">.env.local</code>{" "}
              locally) and redeploy.
            </p>
          </div>
        )}

        {mode === "setup" && (
          <>
            <p className="mt-3 text-[14.5px] text-(--brand-forest-deep)/70">
              No accounts exist yet — create the owner account to get started. You can add more
              team members later from the admin.
            </p>
            <SetupForm />
          </>
        )}

        {mode === "login" && (
          <>
            {reset === "1" && (
              <p className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[14px] text-emerald-900">
                Password updated — log in with your new one.
              </p>
            )}
            <LoginForm />
            <p className="mt-5 text-[14px]">
              <Link
                href="/admin/forgot-password"
                className="underline text-(--brand-forest-deep)/70 hover:text-(--brand-forest-deep)"
              >
                Forgot your password?
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
