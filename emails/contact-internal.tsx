import { Link, Section, Text } from "react-email";
import { EmailLayout, COLORS } from "./_layout";
import { Summary } from "./_summary";
import { CrmLink } from "./_crm-link";

export type ContactInternalProps = {
  reference: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  crmUrl?: string | null;
};

export function ContactInternalEmail(p: ContactInternalProps) {
  return (
    <EmailLayout
      eyebrow="New contact message"
      preview={`Contact · ${p.reference} · ${p.subject || "General"}`}
    >
      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        New contact message
      </Text>
      <Text style={{ margin: 0 }}>
        Replying to this email will reach the sender directly.
      </Text>

      <Summary
        rows={[
          ["Reference", p.reference],
          ["Name", p.name || "-"],
          ["Email", <Link key="e" href={`mailto:${p.email}`} style={{ color: COLORS.ink }}>{p.email}</Link>],
          ["Phone", p.phone ? <Link key="p" href={`tel:${p.phone}`} style={{ color: COLORS.ink }}>{p.phone}</Link> : "-"],
          ["Subject", p.subject || "-"],
        ]}
      />

      <Text
        style={{
          margin: "18px 0 6px",
          fontSize: 13,
          fontWeight: 600,
          color: COLORS.muted,
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        Message
      </Text>
      <Section
        style={{
          padding: "12px 14px",
          background: COLORS.cream,
          border: `1px solid ${COLORS.rule}`,
        }}
      >
        <Text style={{ margin: 0, whiteSpace: "pre-wrap" }}>{p.message}</Text>
      </Section>

      <CrmLink url={p.crmUrl} />
    </EmailLayout>
  );
}

ContactInternalEmail.PreviewProps = {
  reference: "MSG-P4Q5R6",
  name: "Marcus Tate",
  email: "marcus@example.com",
  phone: "07700 900123",
  subject: "Feedback or complaint",
  message:
    "Just wanted to say the team was brilliant on Tuesday, turned up early, super tidy, bins look brand new. Thanks!",
  crmUrl: "https://www.washingwheelies.co.uk/admin/customers/1",
} satisfies ContactInternalProps;

export default ContactInternalEmail;
