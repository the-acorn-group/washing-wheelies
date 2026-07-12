"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  ADMIN_COOKIE,
  adminConfigured,
  checkPassword,
  createSessionToken,
  sessionCookieOptions,
  verifySessionToken,
} from "@/lib/admin-auth";
import {
  CUSTOMER_STATUSES,
  addCustomerNote,
  setCustomerStatus,
  updateCustomerDetails,
  type CustomerStatus,
} from "@/lib/crm";

// The proxy already gates every /admin URL, but server actions are network
// endpoints in their own right — re-check the session before any mutation.
async function requireAdmin() {
  const store = await cookies();
  if (!verifySessionToken(store.get(ADMIN_COOKIE)?.value)) {
    redirect("/admin/login");
  }
}

function parseStatus(value: unknown): CustomerStatus {
  const status = String(value ?? "");
  return (CUSTOMER_STATUSES as readonly string[]).includes(status)
    ? (status as CustomerStatus)
    : "lead";
}

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!adminConfigured()) {
    return { error: "ADMIN_PASSWORD isn't configured on the server." };
  }
  const password = String(formData.get("password") ?? "");
  const token = checkPassword(password) ? createSessionToken() : null;
  if (!token) {
    return { error: "Wrong password, try again." };
  }
  (await cookies()).set(ADMIN_COOKIE, token, sessionCookieOptions);
  redirect("/admin");
}

export async function logout() {
  (await cookies()).set(ADMIN_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  redirect("/admin/login");
}

export type SaveState = { savedAt?: number; error?: string };

export async function saveCustomerDetails(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  await requireAdmin();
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
      status: parseStatus(formData.get("status")),
      collectionDay: String(formData.get("collectionDay") ?? "").trim(),
      accessNotes: String(formData.get("accessNotes") ?? "").trim(),
    });
  } catch (err) {
    console.error("[admin] save failed", err);
    return { error: "Save failed — is the database reachable?" };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/customers/${id}`);
  return { savedAt: Date.now() };
}

export async function addNote(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdmin();
  const id = Number.parseInt(String(formData.get("id") ?? ""), 10);
  const note = String(formData.get("note") ?? "").trim();
  if (!Number.isInteger(id) || id < 1) return { error: "Bad customer id." };
  if (!note) return { error: "Write something first." };

  try {
    await addCustomerNote(id, note);
  } catch (err) {
    console.error("[admin] add note failed", err);
    return { error: "Couldn't add the note — is the database reachable?" };
  }

  revalidatePath(`/admin/customers/${id}`);
  return { savedAt: Date.now() };
}

export async function quickSetStatus(id: number, status: string) {
  await requireAdmin();
  if (!Number.isInteger(id) || id < 1) return;

  try {
    await setCustomerStatus(id, parseStatus(status));
  } catch (err) {
    console.error("[admin] quick status change failed", err);
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/customers/${id}`);
}
