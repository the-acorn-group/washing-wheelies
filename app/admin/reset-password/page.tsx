import Link from "next/link";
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
    <main className="flex-1">
      <div className="mx-auto max-w-sm px-5 pt-16 md:pt-28">
        <h1 className="text-[1.7rem] leading-tight font-semibold tracking-tight">
          Choose a new password
        </h1>

        {invalid ? (
          <div className="mt-5 rounded-md border border-rose-200 bg-rose-50 p-4 text-[14px] text-rose-900">
            <p>This reset link is invalid or has expired.</p>
            <p className="mt-2">
              <Link href="/admin/forgot-password" className="underline font-medium">
                Request a new one
              </Link>
            </p>
          </div>
        ) : (
          <ResetPasswordForm token={token} />
        )}
      </div>
    </main>
  );
}
