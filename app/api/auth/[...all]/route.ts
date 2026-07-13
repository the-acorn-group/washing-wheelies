import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

// The admin UI talks to Better Auth in-process via server actions, so this
// route mostly exists for completeness (and any future OAuth providers).
async function handle(request: Request): Promise<Response> {
  const auth = await getAuth();
  if (!auth) return new Response("Auth is not configured", { status: 503 });
  return auth.handler(request);
}

export const { GET, POST } = toNextJsHandler(handle);
