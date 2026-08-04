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

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // Everything outside /admin is static marketing, the booking flow or the
  // auth endpoints themselves — no session lookup needed.
  if (!pathname.startsWith("/admin")) {
    context.locals.user = null;
    context.locals.session = null;
    return next();
  }

  const session = await getAdminSession(context.request.headers);
  context.locals.user = session?.user ?? null;
  context.locals.session = session?.session ?? null;

  if (!session && !PUBLIC_ADMIN_PATHS.has(pathname)) {
    return context.redirect("/admin/login");
  }

  // Already signed in and staring at the login page — go to the dashboard.
  if (session && pathname === "/admin/login") {
    return context.redirect("/admin");
  }

  return next();
});
