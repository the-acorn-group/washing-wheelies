import type { APIRoute } from "astro";

/**
 * The old booking wizard's steps. The booking is Packed Day's form on /book
 * now, and the wizard's draft (which these read) is gone, so each lands on
 * the form, permanently; a ?postcode= comes along and fills it in. /book/start
 * and /book/waitlist are pages of their own and never reach this.
 */
export const prerender = false;

const OLD_STEPS = new Set(["bins", "when", "details", "done", "resume", "expired"]);

export const GET: APIRoute = ({ params, url }) => {
  if (!OLD_STEPS.has(params.step ?? "")) return new Response(null, { status: 404 });
  return new Response(null, { status: 308, headers: { Location: `/book${url.search}` } });
};
