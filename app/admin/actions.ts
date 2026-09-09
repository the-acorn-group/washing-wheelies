"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { APIError } from "better-auth/api";
import { countAdminUsers, getAuth, requireAdminSession } from "@/lib/auth";
import {
  CUSTOMER_PLANS,
  CUSTOMER_STATUSES,
  addCustomerNote,
  setCustomerStatus,
  updateCustomerDetails,
  type CustomerPlan,
  type CustomerStatus,
} from "@/lib/crm";
import { markThreadRead, sendMessageToCustomer } from "@/lib/messages";
import { deletePushSubscription, savePushSubscription } from "@/lib/push";

function parseStatus(value: unknown): CustomerStatus {
  const status = String(value ?? "");
  return (CUSTOMER_STATUSES as readonly string[]).includes(status)
    ? (status as CustomerStatus)
    : "lead";
}

function parsePlan(value: unknown): CustomerPlan {
  const plan = String(value ?? "");
  return (CUSTOMER_PLANS as readonly string[]).includes(plan)
    ? (plan as CustomerPlan)
    : "monthly";
}

function apiErrorMessage(err: unknown, fallback: string): string {
  return err instanceof APIError && err.message ? err.message : fallback;
}

// --- Sign in / out ----------------------------------------------------------

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const auth = await getAuth();
  if (!auth) {
    return { error: "Admin login isn't configured on the server yet." };
  }
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  try {
    // The nextCookies plugin sets the session cookie for us.
    await auth.api.signInEmail({ body: { email, password } });
  } catch (err) {
    if (err instanceof APIError) return { error: "Wrong email or password, try again." };
    throw err;
  }
  redirect("/admin");
}

// One-time bootstrap: create the owner account when no users exist yet.
// Better Auth's public sign-up stays disabled; this calls the admin plugin's
// create-user endpoint server-side (no headers = no session required).
export async function setupOwner(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const auth = await getAuth();
  if (!auth) {
    return { error: "Admin login isn't configured on the server yet." };
  }
  if ((await countAdminUsers()) > 0) {
    return { error: "An owner account already exists, log in instead." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!name || !email) return { error: "Name and email are required." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };

  try {
    await auth.api.createUser({ body: { name, email, password, role: "admin" } });
    await auth.api.signInEmail({ body: { email, password } });
  } catch (err) {
    return { error: apiErrorMessage(err, "Couldn't create the account.") };
  }
  redirect("/admin");
}

// Always reports success, Better Auth only sends the email if the account
// exists, so this can't be used to probe which emails have accounts.
export async function requestPasswordReset(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const auth = await getAuth();
  if (!auth) return { error: "Admin login isn't configured on the server yet." };

  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email address." };

  try {
    await auth.api.requestPasswordReset({
      body: { email, redirectTo: "/admin/reset-password" },
    });
  } catch (err) {
    console.error("[admin] password reset request failed", err);
    return { error: "Couldn't send the reset email, try again in a minute." };
  }
  return { savedAt: Date.now() };
}

export async function completePasswordReset(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const auth = await getAuth();
  if (!auth) return { error: "Admin login isn't configured on the server yet." };

  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!token) return { error: "This reset link is invalid, request a new one." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };

  try {
    await auth.api.resetPassword({ body: { newPassword: password, token } });
  } catch (err) {
    if (err instanceof APIError) {
      return { error: "This reset link has expired, request a new one." };
    }
    throw err;
  }
  redirect("/admin/login?reset=1");
}

export async function logout() {
  const auth = await getAuth();
  if (auth) {
    try {
      await auth.api.signOut({ headers: await headers() });
    } catch {
      // Session already gone, carry on to the login page.
    }
  }
  redirect("/admin/login");
}

// --- Team management --------------------------------------------------------

/** The shape every admin form action returns. `message` carries a one-line
 *  result for actions whose outcome is not obvious from the page reloading
 *  (how many cleans a round top-up actually booked, say). */
export type SaveState = { savedAt?: number; error?: string; message?: string };

export async function addTeamMember(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const auth = await getAuth();
  if (!auth) return { error: "Auth isn't configured." };

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!name || !email) return { error: "Name and email are required." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };

  try {
    // With headers, the admin plugin checks the caller's role itself.
    await auth.api.createUser({
      body: { name, email, password, role: "admin" },
      headers: await headers(),
    });
  } catch (err) {
    console.error("[admin] add team member failed", err);
    return { error: apiErrorMessage(err, "Couldn't create the account.") };
  }

  revalidatePath("/admin/team");
  return { savedAt: Date.now() };
}

export async function removeTeamMember(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const session = await requireAdminSession();
  const auth = await getAuth();
  if (!auth) return { error: "Auth isn't configured." };

  const userId = String(formData.get("userId") ?? "");
  if (!userId) return { error: "Bad user id." };
  if (userId === session.user.id) {
    return { error: "You can't remove your own account." };
  }

  try {
    await auth.api.removeUser({ body: { userId }, headers: await headers() });
  } catch (err) {
    console.error("[admin] remove team member failed", err);
    return { error: apiErrorMessage(err, "Couldn't remove the account.") };
  }

  revalidatePath("/admin/team");
  return { savedAt: Date.now() };
}

// --- Customer mutations -----------------------------------------------------
// The proxy already gates every /admin URL, but server actions are network
// endpoints in their own right, re-check the session before any mutation.

export async function saveCustomerDetails(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  await requireAdminSession();
  const id = Number.parseInt(String(formData.get("id") ?? ""), 10);
  if (!Number.isInteger(id) || id < 1) return { error: "Bad customer id." };

  try {
    await updateCustomerDetails(id, {
      name: String(formData.get("name") ?? "").trim(),
      businessName: String(formData.get("businessName") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      postcode: String(formData.get("postcode") ?? "").trim(),
      plan: parsePlan(formData.get("plan")),
      status: parseStatus(formData.get("status")),
      collectionDay: String(formData.get("collectionDay") ?? "").trim(),
      accessNotes: String(formData.get("accessNotes") ?? "").trim(),
    });
  } catch (err) {
    console.error("[admin] save failed", err);
    return { error: "Save failed, is the database reachable?" };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${id}`);
  return { savedAt: Date.now() };
}

export async function addNote(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const id = Number.parseInt(String(formData.get("id") ?? ""), 10);
  const note = String(formData.get("note") ?? "").trim();
  if (!Number.isInteger(id) || id < 1) return { error: "Bad customer id." };
  if (!note) return { error: "Write something first." };

  try {
    await addCustomerNote(id, note);
  } catch (err) {
    console.error("[admin] add note failed", err);
    return { error: "Couldn't add the note, is the database reachable?" };
  }

  revalidatePath(`/admin/customers/${id}`);
  return { savedAt: Date.now() };
}

// --- Messages ---------------------------------------------------------------

/**
 * Write to a customer. The message is emailed and stored as one step (see
 * lib/messages.ts), so a send that fails leaves nothing in the thread and the
 * admin's text still in the box.
 */
export async function sendMessage(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const session = await requireAdminSession();
  const id = Number.parseInt(String(formData.get("id") ?? ""), 10);
  const body = String(formData.get("body") ?? "");
  if (!Number.isInteger(id) || id < 1) return { error: "Bad customer id." };
  if (!body.trim()) return { error: "Write something first." };

  let result;
  try {
    result = await sendMessageToCustomer({
      customerId: id,
      body,
      authorName: session.user.name,
      authorUserId: session.user.id,
    });
  } catch (err) {
    console.error("[admin] send message failed", err);
    return { error: "Couldn't send that, is the database reachable?" };
  }
  if (!result.ok) return { error: result.error ?? "Couldn't send that message." };

  revalidatePath(`/admin/customers/${id}`);
  revalidatePath("/admin/inbox");
  return { savedAt: Date.now() };
}

/** Opening a thread is reading it; called from the customer page on mount. */
export async function markMessagesRead(id: number) {
  await requireAdminSession();
  if (!Number.isInteger(id) || id < 1) return;

  try {
    await markThreadRead(id);
  } catch (err) {
    console.error("[admin] mark read failed", err);
    return;
  }

  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/customers/${id}`);
}

// --- Push notifications -------------------------------------------------------

export async function subscribeToPush(sub: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}): Promise<SaveState> {
  const session = await requireAdminSession();
  if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
    return { error: "Bad subscription payload." };
  }
  try {
    await savePushSubscription(session.user.id, {
      endpoint: String(sub.endpoint),
      keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) },
    });
  } catch (err) {
    console.error("[admin] push subscribe failed", err);
    return { error: "Couldn't save the subscription, is the database reachable?" };
  }
  return { savedAt: Date.now() };
}

export async function unsubscribeFromPush(endpoint: string): Promise<SaveState> {
  await requireAdminSession();
  try {
    await deletePushSubscription(String(endpoint ?? ""));
  } catch (err) {
    console.error("[admin] push unsubscribe failed", err);
    return { error: "Couldn't remove the subscription." };
  }
  return { savedAt: Date.now() };
}

export async function quickSetStatus(id: number, status: string) {
  await requireAdminSession();
  if (!Number.isInteger(id) || id < 1) return;

  try {
    await setCustomerStatus(id, parseStatus(status));
  } catch (err) {
    console.error("[admin] quick status change failed", err);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/customers");
  revalidatePath(`/admin/customers/${id}`);
}
