import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

// Browser-side Better Auth client. The login, password-reset and team forms
// call this rather than posting to an action, so the session cookie is set by
// a real response from /api/auth/* — the job the nextCookies() plugin used to
// do for Next server actions.
export const authClient = createAuthClient({
  plugins: [adminClient()],
});
