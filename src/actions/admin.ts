import { ActionError, defineAction } from "astro:actions";
import { z } from "astro/zod";
import { APIError } from "better-auth/api";
import { countAdminUsers, getAuth } from "@/lib/auth";
import {
  CUSTOMER_PLANS,
  CUSTOMER_STATUSES,
  addCustomerNote,
  listActivities,
  setCustomerStatus,
  updateCustomerDetails,
  type CustomerPlan,
  type CustomerStatus,
} from "@/lib/crm";
import { deletePushSubscription, savePushSubscription } from "@/lib/push";

// Admin mutations. Middleware verifies the session for every /admin request
// and puts it on locals, but actions are network endpoints in their own right
// — they're reachable directly — so each one re-checks before writing.
//
// Next's revalidatePath has no Astro equivalent, and the admin is deliberately
// reload-free, so the actions that change something visible return the fresh
// data for the calling island to render.

function requireAdmin(locals: App.Locals) {
  if (!locals.user) {
    throw new ActionError({ code: "UNAUTHORIZED", message: "Sign in to do that." });
  }
  return locals.user;
}

function apiErrorMessage(err: unknown, fallback: string): string {
  return err instanceof APIError && err.message ? err.message : fallback;
}

const statusSchema = z.enum(CUSTOMER_STATUSES as unknown as [CustomerStatus, ...CustomerStatus[]]);
const planSchema = z.enum(CUSTOMER_PLANS as unknown as [CustomerPlan, ...CustomerPlan[]]);
const customerId = z.number().int().positive();

export const admin = {
  saveCustomer: defineAction({
    input: z.object({
      id: customerId,
      name: z.string().trim(),
      businessName: z.string().trim(),
      email: z.string().trim(),
      phone: z.string().trim(),
      address: z.string().trim(),
      postcode: z.string().trim(),
      plan: planSchema,
      status: statusSchema,
      collectionDay: z.string().trim(),
      accessNotes: z.string().trim(),
    }),
    handler: async ({ id, ...fields }, context) => {
      requireAdmin(context.locals);
      try {
        await updateCustomerDetails(id, fields);
      } catch (err) {
        console.error("[admin] save failed", err);
        throw new ActionError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Save failed — is the database reachable?",
        });
      }
      // The status change may have logged an activity, so hand back the
      // refreshed history along with the save time.
      return { savedAt: Date.now(), activities: await listActivities(id) };
    },
  }),

  addNote: defineAction({
    input: z.object({
      id: customerId,
      note: z.string().trim().min(1, "Write something first."),
    }),
    handler: async ({ id, note }, context) => {
      requireAdmin(context.locals);
      try {
        await addCustomerNote(id, note);
      } catch (err) {
        console.error("[admin] add note failed", err);
        throw new ActionError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Couldn't add the note — is the database reachable?",
        });
      }
      return { savedAt: Date.now(), activities: await listActivities(id) };
    },
  }),

  setStatus: defineAction({
    input: z.object({ id: customerId, status: statusSchema }),
    handler: async ({ id, status }, context) => {
      requireAdmin(context.locals);
      try {
        await setCustomerStatus(id, status);
      } catch (err) {
        console.error("[admin] quick status change failed", err);
        throw new ActionError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Couldn't change the status.",
        });
      }
      return { status };
    },
  }),

  // --- Push notifications ---------------------------------------------------

  subscribePush: defineAction({
    input: z.object({
      endpoint: z.string().min(1),
      keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
    }),
    handler: async (sub, context) => {
      const user = requireAdmin(context.locals);
      try {
        await savePushSubscription(user.id, sub);
      } catch (err) {
        console.error("[admin] push subscribe failed", err);
        throw new ActionError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Couldn't save the subscription — is the database reachable?",
        });
      }
      return { subscribed: true };
    },
  }),

  unsubscribePush: defineAction({
    input: z.object({ endpoint: z.string() }),
    handler: async ({ endpoint }, context) => {
      requireAdmin(context.locals);
      try {
        await deletePushSubscription(endpoint);
      } catch (err) {
        console.error("[admin] push unsubscribe failed", err);
        throw new ActionError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Couldn't remove the subscription.",
        });
      }
      return { subscribed: false };
    },
  }),

  // --- One-time bootstrap ---------------------------------------------------
  // Creates the owner account when no users exist yet. Public sign-up stays
  // disabled in Better Auth; this calls the admin plugin's create-user
  // endpoint server-side, which is why it can't go through the browser client
  // (there's no session to authorise it with yet). Guarded by the user count,
  // so it stops working the moment an account exists. The browser signs in
  // afterwards so the session cookie is set by a real /api/auth response.

  bootstrapOwner: defineAction({
    input: z.object({
      name: z.string().trim().min(1, "Name is required."),
      email: z.string().trim().pipe(z.email("That doesn't look like an email address.")),
      password: z.string().min(8, "Use a password of at least 8 characters."),
    }),
    handler: async ({ name, email, password }) => {
      const auth = getAuth();
      if (!auth) {
        throw new ActionError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Admin login isn't configured on the server yet.",
        });
      }
      if ((await countAdminUsers()) > 0) {
        throw new ActionError({
          code: "FORBIDDEN",
          message: "An owner account already exists — log in instead.",
        });
      }

      try {
        await auth.api.createUser({ body: { name, email, password, role: "admin" } });
      } catch (err) {
        throw new ActionError({
          code: "BAD_REQUEST",
          message: apiErrorMessage(err, "Couldn't create the account."),
        });
      }

      return { created: true };
    },
  }),
};
