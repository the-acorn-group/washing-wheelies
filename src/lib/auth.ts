import { env } from "cloudflare:workers";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins/admin";
import { asc, count } from "drizzle-orm";
import { getDb, dbConfigured, type Db } from "./db";
import * as schema from "./db/schema";
import { sendPasswordResetEmail } from "./email";
import { site } from "./site";

// Admin auth is Better Auth (email + password) on the same D1 database as the
// CRM. Public sign-up is disabled: the first account is created by the login
// page's one-time setup flow, and further team members are created from
// /admin/team by a signed-in admin (the admin plugin's create-user endpoint).
// Every account is an "admin" — this is a small team, not a role hierarchy.
//
// Session verification happens once per request in src/middleware.ts, which
// puts the result on Astro.locals. That replaces the old proxy.ts, which could
// only afford an optimistic cookie check because Next middleware was kept
// free of database work.

function createAuth(db: Db) {
  return betterAuth({
    appName: "Washing Wheelies Admin",
    secret: env.BETTER_AUTH_SECRET,
    // Needed to build absolute password-reset links from actions, where
    // there's no incoming auth request to infer the origin from.
    baseURL: env.BETTER_AUTH_URL ?? (import.meta.env.DEV ? undefined : site.url),
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      sendResetPassword: async ({ user, url }) => {
        await sendPasswordResetEmail({ to: user.email, name: user.name, url });
      },
    },
    session: { expiresIn: 30 * 24 * 60 * 60 },
    plugins: [admin({ defaultRole: "admin" })],
  });
}

export type Auth = ReturnType<typeof createAuth>;
export type AdminSession = NonNullable<Awaited<ReturnType<Auth["api"]["getSession"]>>>;

let auth: Auth | null | undefined;

export function authConfigured(): boolean {
  if (!dbConfigured()) return false;
  // Better Auth refuses to run on its default secret in production.
  return Boolean(env.BETTER_AUTH_SECRET) || import.meta.env.DEV;
}

export function getAuth(): Auth | null {
  if (auth !== undefined) return auth;
  auth = null;
  if (!authConfigured()) return null;
  const db = getDb();
  if (!db) return null;
  auth = createAuth(db);
  return auth;
}

export async function getAdminSession(headers: Headers): Promise<AdminSession | null> {
  const instance = getAuth();
  if (!instance) return null;
  try {
    return await instance.api.getSession({ headers });
  } catch (err) {
    console.error("[auth] session lookup failed", err);
    return null;
  }
}

export async function countAdminUsers(): Promise<number> {
  const db = getDb();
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
  const db = getDb();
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
