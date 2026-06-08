import type { APIRoute } from "astro";
import { Resend } from "resend";
import { site } from "@/lib/site";

export const prerender = false;

const fromAddress = `${site.name} <${site.email}>`;

function extractEmail(value: string) {
  const match = value.match(/<([^>]+)>/);
  return match ? match[1] : value.includes("@") ? value : null;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const POST: APIRoute = async ({ request }) => {
  const inboundApiKey = process.env.RESEND_INBOUND_API_KEY;
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  const forwardTo = process.env.INBOUND_FORWARD_TO;

  const resend = inboundApiKey ? new Resend(inboundApiKey) : null;

  if (!resend || !webhookSecret || !forwardTo) {
    console.error("[inbound] missing config", {
      hasInboundApiKey: Boolean(inboundApiKey),
      hasWebhookSecret: Boolean(webhookSecret),
      hasForwardTo: Boolean(forwardTo),
    });
    return new Response("inbound forwarder not configured", { status: 503 });
  }

  const payload = await request.text();

  const id = request.headers.get("svix-id");
  const timestamp = request.headers.get("svix-timestamp");
  const signature = request.headers.get("svix-signature");

  if (!id || !timestamp || !signature) {
    return new Response("missing svix headers", { status: 400 });
  }

  let event;
  try {
    event = resend.webhooks.verify({
      payload,
      headers: { id, timestamp, signature },
      webhookSecret,
    });
  } catch (err) {
    console.error("[inbound] signature verify failed", err);
    return new Response("invalid signature", { status: 401 });
  }

  if (event.type !== "email.received") {
    return Response.json({ message: "ignored" }, { status: 200 });
  }

  const emailId = event.data.email_id;

  const { data: email, error: getError } = await resend.emails.receiving.get(emailId);
  if (getError || !email) {
    console.error("[inbound] failed to fetch email", getError);
    return new Response("failed to fetch email", { status: 502 });
  }

  const { data: attachmentsData, error: attachError } =
    await resend.emails.receiving.attachments.list({ emailId });
  if (attachError) {
    console.error("[inbound] failed to list attachments", attachError);
  }

  const attachments: Array<{
    filename: string;
    content: string;
    content_type?: string;
  }> = [];

  for (const attachment of attachmentsData?.data ?? []) {
    try {
      const res = await fetch(attachment.download_url);
      const buf = Buffer.from(await res.arrayBuffer());
      attachments.push({
        filename: attachment.filename ?? "attachment",
        content: buf.toString("base64"),
        content_type: attachment.content_type,
      });
    } catch (err) {
      console.error("[inbound] failed to download attachment", attachment.filename, err);
    }
  }

  const originalFrom = email.from ?? "unknown sender";
  const originalSubject = email.subject ?? "(no subject)";
  const notice = `<p style="margin:0 0 16px 0;padding:12px 14px;background:#eff4f5;border:1px solid #d8e0e1;font-size:13px;color:#3f4f48;">Forwarded from <strong>${escapeHtml(originalFrom)}</strong></p>`;

  const fallback = `Forwarded from ${originalFrom}\n\n(no body)`;
  const text = email.text
    ? `Forwarded from ${originalFrom}\n\n${email.text}`
    : email.html
      ? undefined
      : fallback;
  const html = email.html ? notice + email.html : undefined;

  const { error: sendError } = await resend.emails.send({
    from: fromAddress,
    to: [forwardTo],
    replyTo: extractEmail(originalFrom) ?? undefined,
    subject: `[Fwd] ${originalSubject}`,
    ...(html ? { html } : { text: text ?? fallback }),
    attachments: attachments.length ? attachments : undefined,
  });

  if (sendError) {
    console.error("[inbound] forward send failed", sendError);
    return new Response("forward failed", { status: 502 });
  }

  return Response.json({ message: "forwarded" });
};
