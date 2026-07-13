import Link from "next/link";
import { redirect } from "next/navigation";
import { authConfigured, countAdminUsers, getAdminSession } from "@/lib/auth";
import { AuthShell } from "../_components/auth-shell";
import { authCardClass } from "../_components/auth-ui";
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
    <AuthShell
      subtitle={
        mode === "setup"
          ? "No accounts yet — set up the owner account"
          : "Log in to manage customers and bookings"
      }
    >
      {mode === "unconfigured" && (
        <div className="mt-7 rounded-2xl border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 p-5 text-[14.5px] text-(--brand-forest-deep)/85">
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
        <div className={authCardClass}>
          <SetupForm />
        </div>
      )}

      {mode === "login" && (
        <>
          {reset === "1" && (
            <p className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14px] text-emerald-900">
              Password updated — log in with your new one.
            </p>
          )}
          <div className={authCardClass}>
            <LoginForm />
          </div>
          <p className="mt-6 text-center text-[14px]">
            <Link
              href="/admin/forgot-password"
              className="underline text-(--brand-forest-deep)/70 hover:text-(--brand-forest-deep)"
            >
              Forgot your password?
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
