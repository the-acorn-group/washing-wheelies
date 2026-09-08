import { Link, Section } from "react-email";
import { COLORS } from "./_layout";

/**
 * Deep-link button into the admin CRM, shown on internal notification emails.
 * Renders nothing when there's no URL (persistence disabled or write failed).
 */
export function CrmLink({ url }: { url?: string | null }) {
  if (!url) return null;
  return (
    <Section style={{ marginTop: 22 }}>
      <Link
        href={url}
        target="_blank"
        rel="noopener"
        style={{
          display: "inline-block",
          background: COLORS.forest,
          color: "#ffffff",
          padding: "11px 20px",
          fontSize: 14,
          fontWeight: 600,
          textDecoration: "none",
          borderRadius: 6,
        }}
      >
        Open in CRM &rarr;
      </Link>
    </Section>
  );
}
