import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { asc, count } from "drizzle-orm";
import { getDb, dbConfigured, type Db } from "./db";
import * as schema from "./db/schema";
import { sendPasswordResetEmail } from "./email";
import { site } from "./site";

// Admin auth is Better Auth (email + password) on the same Postgres database
// as the CRM. Public sign-up is disabled: the first account is created by the
// login page's one-time setup flow, and further team members are created from
// /admin/team by a signed-in admin (the admin plugin's create-user endpoint).
// Every account is an "admin", this is a small team, not a role hierarchy.

function createAuth(db: Db) {
  return betterAuth({
    appName: "Washing Wheelies Admin",
    secret: process.env.BETTER_AUTH_SECRET,
    // Needed to build absolute password-reset links from server actions,
    // where there's no incoming auth request to infer the origin from.
    baseURL:
      process.env.BETTER_AUTH_URL ??
      (process.env.NODE_ENV === "production" ? site.url : undefined),
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      sendResetPassword: async ({ user, url }) => {
        await sendPasswordResetEmail({ to: user.email, name: user.name, url });
      },
    },
    session: { expiresIn: 30 * 24 * 60 * 60 },
    plugins: [admin({ defaultRole: "admin" }), nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;
export type AdminSession = NonNullable<Awaited<ReturnType<Auth["api"]["getSession"]>>>;

let authPromise: Promise<Auth | null> | undefined;

export function authConfigured(): boolean {
  if (!dbConfigured()) return false;
  // Better Auth refuses to run on its default secret in production.
  return Boolean(process.env.BETTER_AUTH_SECRET) || process.env.NODE_ENV === "development";
}

export function getAuth(): Promise<Auth | null> {
  authPromise ??= (async () => {
    if (!authConfigured()) return null;
    const db = await getDb();
    if (!db) return null;
    return createAuth(db);
  })().catch((err) => {
    authPromise = undefined;
    throw err;
  });
  return authPromise;
}

// cache() so the check is one round trip per request no matter how many
// components ask for it. Pages verify inside each streamed section rather than
// above their own chrome, so a page can call this three or four times.
export const getAdminSession = cache(async function getAdminSession(): Promise<
  AdminSession | null
> {
  const auth = await getAuth();
  if (!auth) return null;
  return auth.api.getSession({ headers: await headers() });
});

// The proxy only checks that a session cookie exists; pages and server
// actions call this to verify the session against the database.
export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function countAdminUsers(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select({ n: count() }).from(schema.user);
  return Number(rows[0]?.n ?? 0);
}

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
};

export async function listAdminUsers(): Promise<AdminUser[]> {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      email: schema.user.email,
      createdAt: schema.user.createdAt,
    })
    .from(schema.user)
    .orderBy(asc(schema.user.createdAt));
}
