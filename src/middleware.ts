import { defineMiddleware } from "astro:middleware";

// Applied to every response the Worker makes; public/_headers does the same
// for the prerendered pages and files, which never reach it.
// frame-ancestors 'none' is the important one: a webmail client renders
// message HTML in a sandboxed iframe, so an email link without
// target="_blank" would load the site *inside* that frame, where the sandbox
// blocks every form submission. Refusing to be framed turns that into an
// obvious failure rather than a site that mysteriously stops working. It is
// also standard clickjacking protection.
export const securityHeaders: Record<string, string> = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  // A redirect's headers can be immutable; copy it rather than fail.
  const out = new Response(response.body, response);
  for (const [name, value] of Object.entries(securityHeaders)) out.headers.set(name, value);
  return out;
});
