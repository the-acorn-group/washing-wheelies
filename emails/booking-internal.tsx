import { Link, Section, Text } from "react-email";
import { PLAN_LABELS, type CustomerPlan } from "@/lib/crm-types";
import { EmailLayout, COLORS } from "./_layout";
import { Summary } from "./_summary";
import { CrmLink } from "./_crm-link";

export type BookingInternalProps = {
  reference: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  postcode: string;
  plan: CustomerPlan;
  bins: { general: number; recycling: number; garden: number; food: number };
  totalPerClean: number;
  collectionDay?: string;
  crmUrl?: string | null;
};

function binSummary(bins: BookingInternalProps["bins"]) {
  return (
    [
      bins.general && `${bins.general} general`,
      bins.recycling && `${bins.recycling} recycling`,
      bins.garden && `${bins.garden} garden`,
      bins.food && `${bins.food} food`,
    ]
      .filter(Boolean)
      .join(", ") || "-"
  );
}

export function BookingInternalEmail(p: BookingInternalProps) {
  const fullName = `${p.firstName} ${p.lastName}`.trim() || "-";
  return (
    <EmailLayout
      eyebrow="New booking request"
      preview={`New booking · ${p.reference} · ${p.postcode}`}
    >
      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        New booking request
      </Text>
      <Text style={{ margin: 0 }}>
        Replying to this email will reach the customer directly.
      </Text>

      <Summary
        rows={[
          ["Reference", p.reference],
          ["Name", fullName],
          ["Email", <Link key="e" href={`mailto:${p.email}`} style={{ color: COLORS.ink }}>{p.email}</Link>],
          ["Phone", <Link key="p" href={`tel:${p.phone}`} style={{ color: COLORS.ink }}>{p.phone}</Link>],
          ["Address", <span key="a" style={{ whiteSpace: "pre-wrap" }}>{p.address || "-"}</span>],
          ["Postcode", p.postcode || "-"],
          ["Bins", binSummary(p.bins)],
          ["Plan", PLAN_LABELS[p.plan]],
          ...(p.collectionDay
            ? ([
                [
                  p.plan === "monthly" ? "Collection day" : "Clean day",
                  p.collectionDay,
                ],
              ] as [string, string][])
            : []),
          ["Total per visit", `£${p.totalPerClean}`],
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
            Access notes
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

BookingInternalEmail.PreviewProps = {
  reference: "WW-A1B2C3",
  firstName: "Hannah",
  lastName: "Khan",
  email: "hannah@example.com",
  phone: "07712 345 678",
  address: "12 The Lane\nWarfield\nBracknell",
  notes: "Side gate code 1234. Dogs in the back garden, please knock.",
  postcode: "RG42 3AA",
  plan: "monthly",
  bins: { general: 1, recycling: 1, garden: 0, food: 1 },
  totalPerClean: 15,
  crmUrl: "https://www.washingwheelies.co.uk/admin/customers/1",
} satisfies BookingInternalProps;

export default BookingInternalEmail;
