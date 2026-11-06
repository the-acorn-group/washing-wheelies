import type { APIRoute } from "astro";

/**
 * The CRM moved to Packed Day, message threads and all, keeping each thread's
 * token. Emails sent before the move link to /reply/<token> here, so those
 * links carry on to the same conversation there. Packed Day's reply page is
 * addressed by the business's slug as well as the token.
 */
export const prerender = false;

export const GET: APIRoute = ({ params }) => {
  const slug = process.env.PACKED_DAY_SLUG || "washing-wheelies";
  const location = `https://www.packed.day/reply/${slug}/${encodeURIComponent(params.token ?? "")}`;
  return new Response(null, { status: 308, headers: { Location: location } });
};
