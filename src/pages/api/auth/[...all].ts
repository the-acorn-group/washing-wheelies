import type { APIRoute } from "astro";
import { getAuth } from "@/lib/auth";

// Better Auth's own endpoints (sign-in, sign-out, password reset, and the
// admin plugin's user management). The browser talks to these directly via
// src/lib/auth-client.ts, so the session cookie is set on a real response
// rather than being plumbed back through an action.
export const prerender = false;

export const ALL: APIRoute = async (context) => {
  const auth = getAuth();
  if (!auth) {
    return new Response(JSON.stringify({ error: "Auth is not configured on this server." }), {
      status: 503,
      headers: { "content-type": "application/json" },
    });
  }
  return auth.handler(context.request);
};
