import { Link, Text } from "react-email";
import { EmailLayout, COLORS } from "./_layout";
import { Summary } from "./_summary";

export type WaitlistInternalProps = {
  email: string;
  postcode: string;
};

export function WaitlistInternalEmail(p: WaitlistInternalProps) {
  return (
    <EmailLayout
      eyebrow="Waitlist signup"
      preview={`Waitlist · ${p.postcode || "no postcode"}`}
    >
      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        New waitlist signup
      </Text>

      <Summary
        rows={[
          ["Email", <Link key="e" href={`mailto:${p.email}`} style={{ color: COLORS.ink }}>{p.email}</Link>],
          ["Postcode", p.postcode || "-"],
        ]}
      />

      <Text style={{ margin: "18px 0 0", fontSize: 13, color: COLORS.muted }}>
        Reply to this email to reach the signup directly.
      </Text>
    </EmailLayout>
  );
}

WaitlistInternalEmail.PreviewProps = {
  email: "lewis@example.com",
  postcode: "OX2 7AB",
} satisfies WaitlistInternalProps;

export default WaitlistInternalEmail;
