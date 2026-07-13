import Link from "next/link";
import { ForgotPasswordForm } from "./forgot-password-form";

export const dynamic = "force-dynamic";

export default function ForgotPassword() {
  return (
    <main className="flex-1">
      <div className="mx-auto max-w-sm px-5 pt-16 md:pt-28">
        <h1 className="text-[1.7rem] leading-tight font-semibold tracking-tight">
          Forgot your password?
        </h1>
        <p className="mt-3 text-[14.5px] text-(--brand-forest-deep)/70">
          Enter your email and we&rsquo;ll send you a link to choose a new one.
        </p>
        <ForgotPasswordForm />
        <p className="mt-5 text-[14px]">
          <Link href="/admin/login" className="underline text-(--brand-forest-deep)/70 hover:text-(--brand-forest-deep)">
            Back to login
          </Link>
        </p>
      </div>
    </main>
  );
}
