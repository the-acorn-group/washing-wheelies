import { defineMiddleware } from "astro:middleware";
import { getAdminSession } from "@/lib/auth";

// Replaces proxy.ts. Next middleware was kept free of database work, so it
// could only check that a session cookie was *present* and every page and
// action had to re-verify for real. Astro middleware runs in the same Worker
// as the rest of the request, so it verifies once, properly, and puts the
// result on locals for pages and actions to trust.

const PUBLIC_ADMIN_PATHS = new Set([
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
]);

// Prerendered pages are served straight from assets and never reach this
// middleware, so they get the same set from public/_headers. See that file for
// why frame-ancestors matters here.
const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

function withSecurityHeaders(response: Response): Response {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!response.headers.has(name)) response.headers.set(name, value);
  }
  return response;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  const isAdminPage = pathname.startsWith("/admin");
  // Actions invoked from client-side code POST to /_actions/<name>, not to the
  // page they were called from, so they need the session resolved too — the
  // admin actions read locals.user to authorise themselves. Missing this makes
  // every admin mutation fail with UNAUTHORIZED even when signed in.
  const isAction = pathname.startsWith("/_actions/");

  // Everything else is static marketing, the booking flow or the auth
  // endpoints themselves — no session lookup needed.
  if (!isAdminPage && !isAction) {
    context.locals.user = null;
    context.locals.session = null;
    return withSecurityHeaders(await next());
  }

  const session = await getAdminSession(context.request.headers);
  context.locals.user = session?.user ?? null;
  context.locals.session = session?.session ?? null;

  // Only pages redirect. An unauthenticated action should get the action's own
  // UNAUTHORIZED error, not an HTML login page.
  if (isAdminPage) {
    if (!session && !PUBLIC_ADMIN_PATHS.has(pathname)) {
      return withSecurityHeaders(context.redirect("/admin/login"));
    }

    // Already signed in and staring at the login page — go to the dashboard.
    if (session && pathname === "/admin/login") {
      return withSecurityHeaders(context.redirect("/admin"));
    }
  }

  return withSecurityHeaders(await next());
});
