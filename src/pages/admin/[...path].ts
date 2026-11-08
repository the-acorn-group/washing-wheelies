import type { APIRoute } from "astro";

/** Bookmarks and the old installed admin app: the admin is Packed Day's now. */
export const prerender = false;

export const GET: APIRoute = () =>
  new Response(null, { status: 307, headers: { Location: "https://www.packed.day/admin" } });
