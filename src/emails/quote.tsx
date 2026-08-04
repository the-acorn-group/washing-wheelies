import { Link, Section, Text } from "react-email";
import { PLAN_LABELS, type CustomerPlan } from "@/lib/crm-types";
import { EmailLayout, COLORS } from "./_layout";
import { Summary } from "./_summary";

export type QuoteEmailProps = {
  url: string;
  postcode: string;
  plan: CustomerPlan;
  bins: { general: number; recycling: number; garden: number; food: number };
  totalPerClean: number;
};

function binSummary(bins: QuoteEmailProps["bins"]) {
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

export function QuoteEmail(props: QuoteEmailProps) {
  return (
    <EmailLayout
      eyebrow="Your quote"
      preview={`Your Washing Wheelies quote · £${props.totalPerClean} per clean`}
    >
      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        Here&rsquo;s your quote.
      </Text>
      <Text style={{ margin: "0 0 16px" }}>
        No card needed now — pick up your booking whenever you&rsquo;re ready,
        on any device.
      </Text>

      <Summary
        rows={[
          ["Postcode", props.postcode || "-"],
          ["Bins", binSummary(props.bins)],
          ["Plan", PLAN_LABELS[props.plan]],
          ["Total per visit", `£${props.totalPerClean}`],
        ]}
      />

      <Section style={{ marginTop: 20 }}>
        <Link
          href={props.url}
          target="_blank"
          rel="noopener"
          style={{
            display: "inline-block",
            background: COLORS.forest,
            color: "#ffffff",
            padding: "12px 22px",
            borderRadius: 6,
            fontSize: 15,
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Finish your booking →
        </Link>
      </Section>

      <Text style={{ margin: "18px 0 0", fontSize: 13, color: COLORS.muted }}>
        {props.plan === "one-off"
          ? "One-off cleans are paid by contactless card on the day."
          : "The regular round runs every 4 weeks, food caddy washed free."}
      </Text>
    </EmailLayout>
  );
}

QuoteEmail.PreviewProps = {
  url: "https://www.washingwheelies.co.uk/book/when?postcode=RG4+7AA&plan=one-off",
  postcode: "RG4 7AA",
  plan: "one-off",
  bins: { general: 1, recycling: 1, garden: 0, food: 0 },
  totalPerClean: 15,
} satisfies QuoteEmailProps;

export default QuoteEmail;
