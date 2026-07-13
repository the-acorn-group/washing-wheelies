import Link from "next/link";
import { AuthShell } from "../_components/auth-shell";
import { authCardClass } from "../_components/auth-ui";
import { ForgotPasswordForm } from "./forgot-password-form";

export const dynamic = "force-dynamic";

export default function ForgotPassword() {
  return (
    <AuthShell subtitle="Enter your email and we'll send a link to choose a new password">
      <div className={authCardClass}>
        <ForgotPasswordForm />
      </div>
      <p className="mt-6 text-center text-[14px]">
        <Link
          href="/admin/login"
          className="underline text-(--brand-forest-deep)/70 hover:text-(--brand-forest-deep)"
        >
          Back to login
        </Link>
      </p>
    </AuthShell>
  );
}
