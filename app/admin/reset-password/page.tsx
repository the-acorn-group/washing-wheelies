import Link from "next/link";
import { AuthShell } from "../_components/auth-shell";
import { authCardClass } from "../_components/auth-ui";
import { ResetPasswordForm } from "./reset-password-form";

export const dynamic = "force-dynamic";

export default async function ResetPassword({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  const invalid = Boolean(error) || !token;

  return (
    <AuthShell subtitle="Choose a new password">
      {invalid ? (
        <div className="mt-7 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-[14px] text-rose-900">
          <p>This reset link is invalid or has expired.</p>
          <p className="mt-2">
            <Link href="/admin/forgot-password" className="underline font-medium">
              Request a new one
            </Link>
          </p>
        </div>
      ) : (
        <div className={authCardClass}>
          <ResetPasswordForm token={token} />
        </div>
      )}
    </AuthShell>
  );
}
