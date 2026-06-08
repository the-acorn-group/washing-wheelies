import { Text } from "react-email";
import { EmailLayout } from "./_layout";

export type ContactCustomerProps = {
  ref: string;
  name: string;
};

export function ContactCustomerEmail(p: ContactCustomerProps) {
  return (
    <EmailLayout
      eyebrow="Message received"
      preview={`We've got your message · ${p.ref}`}
    >
      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        Thanks{p.name ? `, ${p.name}` : ""}.
      </Text>
      <Text style={{ margin: "0 0 12px" }}>
        We&rsquo;ve got your message and will come back to you as soon as we can,
        usually within one business day.
      </Text>
      <Text style={{ margin: 0 }}>
        Your reference is <strong>{p.ref}</strong>.
      </Text>
    </EmailLayout>
  );
}

ContactCustomerEmail.PreviewProps = {
  ref: "MSG-P4Q5R6",
  name: "Marcus",
} satisfies ContactCustomerProps;

export default ContactCustomerEmail;
