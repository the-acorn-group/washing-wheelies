import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "react-email";
import { site } from "@/lib/site";

const COLORS = {
  ink: "#13301f",
  forest: "#006938",
  paper: "#ffffff",
  cream: "#eff4f5",
  rule: "#d1ddc8",
  muted: "#5a6660",
};

const FONT_STACK =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

type Props = {
  /** small label shown under the wordmark */
  eyebrow: string;
  /** hidden preview text for the inbox listing */
  preview?: string;
  children: React.ReactNode;
};

export function EmailLayout({ eyebrow, preview, children }: Props) {
  return (
    <Html lang="en">
      <Head />
      {preview && <Preview>{preview}</Preview>}
      <Body
        style={{
          margin: 0,
          padding: 0,
          background: COLORS.cream,
          fontFamily: FONT_STACK,
          color: COLORS.ink,
        }}
      >
        <Container
          style={{
            maxWidth: 560,
            margin: "32px auto",
            background: COLORS.paper,
            border: `1px solid ${COLORS.rule}`,
          }}
        >
          <Section style={{ padding: "24px 28px", borderBottom: `1px solid ${COLORS.rule}` }}>
            <Text
              style={{
                margin: 0,
                fontSize: 13,
                fontWeight: 600,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                color: COLORS.ink,
              }}
            >
              {site.name}
            </Text>
            <Text style={{ margin: "4px 0 0 0", fontSize: 12, color: COLORS.muted }}>
              {eyebrow}
            </Text>
          </Section>

          <Section style={{ padding: 28, fontSize: 15, lineHeight: 1.55 }}>
            {children}
          </Section>

          <Hr style={{ margin: 0, borderColor: COLORS.rule }} />
          <Section style={{ padding: "18px 28px", fontSize: 12, color: COLORS.muted }}>
            <Link href={site.emailHref} style={{ color: COLORS.muted, textDecoration: "underline" }}>
              {site.email}
            </Link>
            &nbsp;·&nbsp;
            <Link href={site.phoneHref} style={{ color: COLORS.muted, textDecoration: "underline" }}>
              {site.phone}
            </Link>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export { COLORS, FONT_STACK };
