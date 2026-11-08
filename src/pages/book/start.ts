import type { APIRoute } from "astro";

/**
 * Where the form used to be, after a postcode check on /book. The form is on
 * /book now and checks the postcode itself, so a link here (a bookmark, an
 * email, an old page) goes there with its postcode and plan kept.
 */
export const prerender = false;

export const GET: APIRoute = ({ url }) => {
  const kept = new URLSearchParams();
  for (const name of ["postcode", "plan"]) {
    const value = url.searchParams.get(name);
    if (value) kept.set(name, value);
  }
  const query = kept.toString();
  return new Response(null, { status: 307, headers: { Location: query ? `/book?${query}` : "/book" } });
};
