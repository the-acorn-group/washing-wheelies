import "server-only";
import { Client } from "pg";

type LeadSubmissionInput = {
  leadType: "booking" | "contact" | "commercial" | "waitlist";
  ref?: string;
  email?: string;
  payload: Record<string, unknown>;
  sourceIp?: string;
  userAgent?: string;
};

type FunnelEventInput = {
  event: string;
  metadata?: Record<string, unknown>;
  sourceIp?: string;
  userAgent?: string;
  ref?: string;
};

const databaseUrl = process.env.LEADS_DATABASE_URL ?? process.env.DATABASE_URL;
const crmWebhookUrl = process.env.CRM_WEBHOOK_URL;
const sslOverride = process.env.LEADS_DATABASE_SSL;

function parseSslFlag(value: string | undefined) {
  if (!value) return process.env.NODE_ENV === "production";
  const normalised = value.trim().toLowerCase();
  if (["false", "0", "no", "off"].includes(normalised)) return false;
  if (["true", "1", "yes", "on"].includes(normalised)) return true;
  return process.env.NODE_ENV === "production";
}

const useSsl = parseSslFlag(sslOverride);

let clientPromise: Promise<Client> | null = null;
let schemaReady = false;

async function getClient() {
  if (!databaseUrl) return null;
  if (!clientPromise) {
    clientPromise = (async () => {
      const client = new Client({
        connectionString: databaseUrl,
        ssl: useSsl ? {} : undefined,
      });
      await client.connect();
      return client;
    })();
  }

  const client = await clientPromise;
  if (!schemaReady) {
    await client.query(`
      CREATE TABLE IF NOT EXISTS lead_submissions (
        id BIGSERIAL PRIMARY KEY,
        lead_type TEXT NOT NULL,
        ref TEXT,
        email TEXT,
        source_ip TEXT,
        user_agent TEXT,
        payload JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS funnel_events (
        id BIGSERIAL PRIMARY KEY,
        event_name TEXT NOT NULL,
        ref TEXT,
        source_ip TEXT,
        user_agent TEXT,
        metadata JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    schemaReady = true;
  }

  return client;
}

async function sendCrmWebhook(kind: "lead" | "event", body: Record<string, unknown>) {
  if (!crmWebhookUrl) return;

  try {
    await fetch(crmWebhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, ...body }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    console.error("[leads] crm webhook failed", err);
  }
}

export async function storeLeadSubmission(input: LeadSubmissionInput) {
  const client = await getClient();
  if (!client) return;

  try {
    await client.query(
      `
      INSERT INTO lead_submissions (lead_type, ref, email, source_ip, user_agent, payload)
      VALUES ($1, $2, $3, $4, $5, $6::jsonb)
      `,
      [
        input.leadType,
        input.ref ?? null,
        input.email ?? null,
        input.sourceIp ?? null,
        input.userAgent ?? null,
        JSON.stringify(input.payload),
      ],
    );
  } catch (err) {
    console.error("[leads] failed to store lead", err);
  }

  await sendCrmWebhook("lead", input);
}

export async function storeFunnelEvent(input: FunnelEventInput) {
  const client = await getClient();
  if (!client) return;

  try {
    await client.query(
      `
      INSERT INTO funnel_events (event_name, ref, source_ip, user_agent, metadata)
      VALUES ($1, $2, $3, $4, $5::jsonb)
      `,
      [
        input.event,
        input.ref ?? null,
        input.sourceIp ?? null,
        input.userAgent ?? null,
        JSON.stringify(input.metadata ?? {}),
      ],
    );
  } catch (err) {
    console.error("[leads] failed to store funnel event", err);
  }

  await sendCrmWebhook("event", input);
}
