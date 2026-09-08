import { Text } from "react-email";
import { EmailLayout, COLORS } from "./_layout";
import { CrmLink } from "./_crm-link";

export type MessageInternalProps = {
  name: string;
  email: string;
  body: string;
  crmUrl?: string | null;
};

export function MessageInternalEmail(p: MessageInternalProps) {
  return (
    <EmailLayout eyebrow="Customer reply" preview={`${p.name}: ${p.body.slice(0, 100)}`}>
      <Text style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 600 }}>
        {p.name} replied
      </Text>
      <Text style={{ margin: "0 0 16px", fontSize: 13, color: COLORS.muted }}>{p.email}</Text>

      <Text
        style={{
          margin: 0,
          padding: "14px 16px",
          background: COLORS.cream,
          whiteSpace: "pre-line",
        }}
      >
        {p.body}
      </Text>

      <CrmLink url={p.crmUrl} />
    </EmailLayout>
  );
}

MessageInternalEmail.PreviewProps = {
  name: "Marcus Hale",
  email: "marcus@example.com",
  body: "Tuesday's perfect, gate will be open. Can you do the food caddy too?",
  crmUrl: "https://www.washingwheelies.co.uk/admin/customers/42",
} satisfies MessageInternalProps;

export default MessageInternalEmail;
