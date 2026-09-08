import { Link, Section, Text } from "react-email";
import { EmailLayout, COLORS } from "./_layout";
import { Summary } from "./_summary";
import { CrmLink } from "./_crm-link";

export type CommercialInternalProps = {
  reference: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  binSummary: string;
  frequency: string;
  notes: string;
  crmUrl?: string | null;
};

export function CommercialInternalEmail(p: CommercialInternalProps) {
  return (
    <EmailLayout
      eyebrow="New commercial enquiry"
      preview={`Commercial enquiry · ${p.reference} · ${p.businessName || "no business name"}`}
    >
      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        New commercial enquiry
      </Text>
      <Text style={{ margin: 0 }}>
        Replying to this email will reach the contact directly.
      </Text>

      <Summary
        rows={[
          ["Reference", p.reference],
          ["Business", p.businessName || "-"],
          ["Contact", p.contactName || "-"],
          ["Email", <Link key="e" href={`mailto:${p.email}`} style={{ color: COLORS.ink }}>{p.email}</Link>],
          ["Phone", <Link key="p" href={`tel:${p.phone}`} style={{ color: COLORS.ink }}>{p.phone}</Link>],
          ["Site address", <span key="a" style={{ whiteSpace: "pre-wrap" }}>{p.address || "-"}</span>],
          ["Bins / sizes", p.binSummary || "-"],
          ["Frequency", p.frequency || "-"],
        ]}
      />

      {p.notes && (
        <>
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
            Notes
          </Text>
          <Section
            style={{
              padding: "12px 14px",
              background: COLORS.cream,
              border: `1px solid ${COLORS.rule}`,
            }}
          >
            <Text style={{ margin: 0, whiteSpace: "pre-wrap" }}>{p.notes}</Text>
          </Section>
        </>
      )}

      <CrmLink url={p.crmUrl} />
    </EmailLayout>
  );
}

CommercialInternalEmail.PreviewProps = {
  reference: "COM-X9Y2Z3",
  businessName: "The Crown & Anchor",
  contactName: "Priya Sharma",
  email: "priya@crownandanchor.example",
  phone: "01256 123 456",
  address: "12 High Street, Basingstoke, RG21 7QD",
  binSummary: "2× 1100L Eurobins, 1× food caddy",
  frequency: "Fortnightly",
  notes: "Cleans before 9am please, kitchen team starts at 10.",
  crmUrl: "https://www.washingwheelies.co.uk/admin/customers/1",
} satisfies CommercialInternalProps;

export default CommercialInternalEmail;
