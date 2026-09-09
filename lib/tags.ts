import "server-only";

import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import { getDb, dbConfigured } from "./db";
import { customerTags, customers, tags } from "./db/schema";
import { TAG_COLORS, TAG_MAX_LENGTH, type Tag, type TagColor } from "./crm-types";

// Customer segmentation. Tags are shared rows joined to customers, not a
// text column, so renaming one relabels every customer at once and the
// customer list can filter on an indexed join instead of a LIKE.

export { TAG_COLORS, TAG_MAX_LENGTH, type Tag, type TagColor } from "./crm-types";

export function tagsConfigured(): boolean {
  return dbConfigured();
}

function rowToTag(row: { id: number; name: string; color: string }): Tag {
  const color = row.color as TagColor;
  return {
    id: row.id,
    name: row.name,
    color: TAG_COLORS.includes(color) ? color : "slate",
  };
}

export function normaliseTagName(name: string): string {
  return name.trim().replace(/\s+/g, " ").slice(0, TAG_MAX_LENGTH);
}

/** Every tag, alphabetical, with how many customers carry it. */
export async function listTags(): Promise<Tag[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({
      id: tags.id,
      name: tags.name,
      color: tags.color,
      n: count(customerTags.customerId),
    })
    .from(tags)
    .leftJoin(customerTags, eq(customerTags.tagId, tags.id))
    .groupBy(tags.id, tags.name, tags.color)
    .orderBy(asc(sql`lower(${tags.name})`));
  return rows.map((row) => ({ ...rowToTag(row), customerCount: Number(row.n) }));
}

/**
 * Tags for a set of customers in one query, keyed by customer id. The list
 * view uses this rather than a per-row lookup, which would be one round trip
 * per customer against a database reached over HTTP.
 */
export async function tagsForCustomers(
  customerIds: number[],
): Promise<Map<number, Tag[]>> {
  const byCustomer = new Map<number, Tag[]>();
  const db = await getDb();
  if (!db || customerIds.length === 0) return byCustomer;

  const rows = await db
    .select({
      customerId: customerTags.customerId,
      id: tags.id,
      name: tags.name,
      color: tags.color,
    })
    .from(customerTags)
    .innerJoin(tags, eq(tags.id, customerTags.tagId))
    .where(inArray(customerTags.customerId, customerIds))
    .orderBy(asc(sql`lower(${tags.name})`));

  for (const row of rows) {
    const tag = rowToTag(row);
    const list = byCustomer.get(row.customerId);
    if (list) list.push(tag);
    else byCustomer.set(row.customerId, [tag]);
  }
  return byCustomer;
}

export async function listCustomerTags(customerId: number): Promise<Tag[]> {
  const map = await tagsForCustomers([customerId]);
  return map.get(customerId) ?? [];
}

/**
 * Find a tag by name or create it, case-insensitively. Returns null for an
 * empty name so callers can treat "nothing typed" as a no-op.
 */
export async function ensureTag(name: string, color: TagColor = "slate"): Promise<Tag | null> {
  const db = await getDb();
  const clean = normaliseTagName(name);
  if (!db || !clean) return null;

  const existing = await db
    .select()
    .from(tags)
    .where(sql`lower(${tags.name}) = ${clean.toLowerCase()}`)
    .limit(1);
  if (existing[0]) return rowToTag(existing[0]);

  const inserted = await db
    .insert(tags)
    .values({ name: clean, color: TAG_COLORS.includes(color) ? color : "slate" })
    // Two admins typing the same new tag at once: take the row that won.
    .onConflictDoNothing()
    .returning();
  if (inserted[0]) return rowToTag(inserted[0]);

  const raced = await db
    .select()
    .from(tags)
    .where(sql`lower(${tags.name}) = ${clean.toLowerCase()}`)
    .limit(1);
  return raced[0] ? rowToTag(raced[0]) : null;
}

/** Attach a tag to a customer, creating the tag if it is new. */
export async function addTagToCustomer(
  customerId: number,
  name: string,
  color: TagColor = "slate",
): Promise<Tag | null> {
  const db = await getDb();
  if (!db) return null;
  const tag = await ensureTag(name, color);
  if (!tag) return null;
  await db.insert(customerTags).values({ customerId, tagId: tag.id }).onConflictDoNothing();
  await db.update(customers).set({ updatedAt: new Date() }).where(eq(customers.id, customerId));
  return tag;
}

export async function removeTagFromCustomer(customerId: number, tagId: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .delete(customerTags)
    .where(and(eq(customerTags.customerId, customerId), eq(customerTags.tagId, tagId)));
  await db.update(customers).set({ updatedAt: new Date() }).where(eq(customers.id, customerId));
}

/** Delete a tag everywhere. The join rows go with it (ON DELETE CASCADE). */
export async function deleteTag(tagId: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(tags).where(eq(tags.id, tagId));
}

export async function renameTag(tagId: number, name: string, color: TagColor) {
  const db = await getDb();
  const clean = normaliseTagName(name);
  if (!db || !clean) return;
  await db
    .update(tags)
    .set({ name: clean, color: TAG_COLORS.includes(color) ? color : "slate" })
    .where(eq(tags.id, tagId));
}
