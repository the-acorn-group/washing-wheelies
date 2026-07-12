import { defineMiddleware } from "astro:middleware";
import { isAdmin } from "@/lib/admin-auth";

// Everything under /admin requires a valid session cookie except the login
// page itself. All /admin routes are on-demand (prerender = false), so this
// check always runs at request time; other routes pass straight through.
export const onRequest = defineMiddleware((context, next) => {
  const { pathname } = context.url;
  if (!pathname.startsWith("/admin") || pathname === "/admin/login") {
    return next();
  }
  if (!isAdmin(context.cookies)) {
    return context.redirect("/admin/login");
  }
  return next();
});
