import { Link, Text } from "react-email";
import { EmailLayout } from "./_layout";

export type ResetPasswordProps = {
  name: string;
  url: string;
};

export function ResetPasswordEmail(p: ResetPasswordProps) {
  return (
    <EmailLayout eyebrow="Admin password reset" preview="Reset your admin password">
      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        Hi{p.name ? ` ${p.name}` : ""},
      </Text>
      <Text style={{ margin: "0 0 12px" }}>
        Someone asked to reset the password for your Washing Wheelies admin account. If that was
        you, use the link below — it works for one hour.
      </Text>
      <Text style={{ margin: "0 0 12px" }}>
        <Link
          href={p.url}
          target="_blank"
          rel="noopener"
          style={{
            display: "inline-block",
            background: "#006938",
            color: "#ffffff",
            padding: "10px 18px",
            borderRadius: 6,
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Choose a new password
        </Link>
      </Text>
      <Text style={{ margin: 0, color: "#5a6660", fontSize: 13 }}>
        If you didn&rsquo;t ask for this, you can ignore this email — your password won&rsquo;t
        change.
      </Text>
    </EmailLayout>
  );
}

ResetPasswordEmail.PreviewProps = {
  name: "Elliot",
  url: "https://www.washingwheelies.co.uk/admin/reset-password?token=example",
} satisfies ResetPasswordProps;

export default ResetPasswordEmail;
