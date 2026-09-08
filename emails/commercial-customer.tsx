import { Text } from "react-email";
import { EmailLayout } from "./_layout";
import { Summary } from "./_summary";

export type CommercialCustomerProps = {
  reference: string;
  businessName: string;
  contactName: string;
  address: string;
  binSummary: string;
  frequency: string;
};

export function CommercialCustomerEmail(p: CommercialCustomerProps) {
  return (
    <EmailLayout
      eyebrow="Enquiry received"
      preview={`Your enquiry · ${p.reference}`}
    >
      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        Thanks{p.contactName ? `, ${p.contactName}` : ""}.
      </Text>
      <Text style={{ margin: "0 0 12px" }}>
        We&rsquo;ve got your enquiry for {p.businessName || "your business"}. We&rsquo;ll
        review what you sent and come back within one business day with a quote or a question.
      </Text>
      <Text style={{ margin: 0 }}>
        Your reference is <strong>{p.reference}</strong>.
      </Text>

      <Summary
        rows={[
          ["Reference", p.reference],
          ["Business", p.businessName || "-"],
          ["Contact", p.contactName || "-"],
          ["Site address", p.address || "-"],
          ["Bins / sizes", p.binSummary || "-"],
          ["Frequency", p.frequency || "-"],
        ]}
      />
    </EmailLayout>
  );
}

CommercialCustomerEmail.PreviewProps = {
  reference: "COM-X9Y2Z3",
  businessName: "The Crown & Anchor",
  contactName: "Priya",
  address: "12 High Street, Basingstoke, RG21 7QD",
  binSummary: "2× 1100L Eurobins, 1× food caddy",
  frequency: "Fortnightly",
} satisfies CommercialCustomerProps;

export default CommercialCustomerEmail;
