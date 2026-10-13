import { redirect } from "next/navigation";

/**
 * Where the form used to be, after a postcode check on /book. The form is on
 * /book now and checks the postcode itself, so a link here (a bookmark, an
 * email, an old page) goes there with its postcode and plan kept.
 */
export default async function BookStart({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const kept = new URLSearchParams();
  for (const name of ["postcode", "plan"]) {
    const value = params[name];
    if (typeof value === "string" && value) kept.set(name, value);
  }
  const query = kept.toString();
  redirect(query ? `/book?${query}` : "/book");
}
