"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import {
  TAG_COLORS,
  addTagToCustomer,
  deleteTag,
  ensureTag,
  removeTagFromCustomer,
  renameTag,
  type TagColor,
} from "@/lib/tags";
import type { SaveState } from "../../actions";

// Tag mutations. Tags appear on the customer list, on each customer, and on
// the tag manager, so every change revalidates all three.

function parseColor(value: unknown): TagColor {
  const color = String(value ?? "");
  return (TAG_COLORS as readonly string[]).includes(color) ? (color as TagColor) : "slate";
}

function revalidateTags(customerId?: number) {
  revalidatePath("/admin/customers");
  revalidatePath("/admin/tags");
  if (customerId) revalidatePath(`/admin/customers/${customerId}`);
}

export async function tagCustomer(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const customerId = Number.parseInt(String(formData.get("customerId") ?? ""), 10);
  const name = String(formData.get("name") ?? "").trim();
  if (!Number.isInteger(customerId) || customerId < 1) return { error: "Bad customer id." };
  if (!name) return { error: "Type a tag name." };

  try {
    const tag = await addTagToCustomer(customerId, name, parseColor(formData.get("color")));
    if (!tag) return { error: "Couldn't add that tag." };
  } catch (err) {
    console.error("[admin] tag customer failed", err);
    return { error: "Couldn't add that tag, is the database reachable?" };
  }

  revalidateTags(customerId);
  return { savedAt: Date.now() };
}

export async function untagCustomer(customerId: number, tagId: number) {
  await requireAdminSession();
  if (!Number.isInteger(customerId) || !Number.isInteger(tagId)) return;
  try {
    await removeTagFromCustomer(customerId, tagId);
    revalidateTags(customerId);
  } catch (err) {
    console.error("[admin] untag customer failed", err);
  }
}

export async function createTag(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Give the tag a name." };

  try {
    const tag = await ensureTag(name, parseColor(formData.get("color")));
    if (!tag) return { error: "Couldn't create that tag." };
  } catch (err) {
    console.error("[admin] create tag failed", err);
    return { error: "Couldn't create that tag, is the database reachable?" };
  }

  revalidateTags();
  return { savedAt: Date.now() };
}

export async function saveTag(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const id = Number.parseInt(String(formData.get("id") ?? ""), 10);
  const name = String(formData.get("name") ?? "").trim();
  if (!Number.isInteger(id) || id < 1) return { error: "Bad tag id." };
  if (!name) return { error: "A tag needs a name." };

  try {
    await renameTag(id, name, parseColor(formData.get("color")));
  } catch (err) {
    console.error("[admin] rename tag failed", err);
    return { error: "Couldn't save that tag." };
  }

  revalidateTags();
  return { savedAt: Date.now() };
}

/** Deletes the tag everywhere; the customer joins go with it (ON DELETE CASCADE). */
export async function removeTag(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const id = Number.parseInt(String(formData.get("id") ?? ""), 10);
  if (!Number.isInteger(id) || id < 1) return { error: "Bad tag id." };

  try {
    await deleteTag(id);
  } catch (err) {
    console.error("[admin] delete tag failed", err);
    return { error: "Couldn't delete that tag." };
  }

  revalidateTags();
  return { savedAt: Date.now() };
}
