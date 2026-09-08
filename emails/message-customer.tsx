import { Link, Text } from "react-email";
import { EmailLayout, COLORS } from "./_layout";
import { REPLY_MARKER } from "@/lib/messages-types";

export type MessageCustomerProps = {
  /** What the admin typed, verbatim. */
  body: string;
  /** Customer's first name, if we have one. */
  name: string;
  /** Who it's from, shown as the sign-off. */
  fromName: string;
  /** Tokenised reply page, the fallback when replying by mail can't work. */
  replyUrl: string;
  /** Whether a plain reply in their mail client comes back to us. */
  canReplyByEmail: boolean;
};

export function MessageCustomerEmail(p: MessageCustomerProps) {
  return (
    <EmailLayout
      eyebrow="Message from the team"
      preview={p.body.slice(0, 120)}
    >
      {/* Only when replying by mail is a route back. It sits at the top on
          purpose: their reply gets quoted underneath it, so this line is where
          the new words stop and the history begins. With inbound off it would
          be an instruction nobody can follow, so it doesn't render at all. */}
      {p.canReplyByEmail && (
        <Text style={{ margin: "0 0 16px", fontSize: 11, color: COLORS.muted }}>
          {REPLY_MARKER}
        </Text>
      )}

      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        Hi{p.name ? ` ${p.name}` : ""},
      </Text>

      {p.body.split(/\n{2,}/).map((paragraph, i) => (
        <Text key={i} style={{ margin: "0 0 12px", whiteSpace: "pre-line" }}>
          {paragraph}
        </Text>
      ))}

      {p.fromName && (
        <Text style={{ margin: "18px 0 0" }}>
          {p.fromName}
          <br />
          <span style={{ color: COLORS.muted, fontSize: 13 }}>Washing Wheelies</span>
        </Text>
      )}

      <Text style={{ margin: "24px 0 10px", fontSize: 13, color: COLORS.muted }}>
        {p.canReplyByEmail
          ? "Just hit reply and we'll see it, or use the button below."
          : "Use the button below to write back and we'll pick it up."}
      </Text>

      <Link
        href={p.replyUrl}
        target="_blank"
        rel="noopener"
        style={{
          display: "inline-block",
          background: COLORS.forest,
          color: "#ffffff",
          padding: "11px 20px",
          borderRadius: 6,
          fontSize: 14,
          fontWeight: 600,
          textDecoration: "none",
        }}
      >
        Reply to us &rarr;
      </Link>
    </EmailLayout>
  );
}

MessageCustomerEmail.PreviewProps = {
  body: "Hi Marcus, we're on your street on Tuesday morning.\n\nCould you leave the side gate unlocked?",
  name: "Marcus",
  fromName: "Elliot",
  replyUrl: "https://www.washingwheelies.co.uk/reply/8Kd2mQ1xTb",
  canReplyByEmail: false,
} satisfies MessageCustomerProps;

export default MessageCustomerEmail;
