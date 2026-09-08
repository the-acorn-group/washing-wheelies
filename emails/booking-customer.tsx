import { Text } from "react-email";
import { PLAN_LABELS, type CustomerPlan } from "@/lib/crm-types";
import { EmailLayout, COLORS } from "./_layout";
import { Summary } from "./_summary";

export type BookingCustomerProps = {
  reference: string;
  firstName: string;
  postcode: string;
  plan: CustomerPlan;
  bins: { general: number; recycling: number; garden: number; food: number };
  totalPerClean: number;
  collectionDay?: string;
};

function binSummary(bins: BookingCustomerProps["bins"]) {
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

export function BookingCustomerEmail(props: BookingCustomerProps) {
  return (
    <EmailLayout
      eyebrow="Booking pending"
      preview={`Your booking is pending · ${props.reference}`}
    >
      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        Thanks{props.firstName ? `, ${props.firstName}` : ""}.
      </Text>
      <Text style={{ margin: "0 0 12px" }}>
        {props.collectionDay
          ? "We’ve got your booking request. We’ll email again to confirm your clean, usually within a few hours."
          : "We’ve got your booking request. We’ll match your address to a council collection day and email again to confirm, usually within a few hours."}
      </Text>
      <Text style={{ margin: 0 }}>
        Quote ref <strong>{props.reference}</strong> if you need to call us in the meantime.
      </Text>

      <Summary
        rows={[
          ["Reference", props.reference],
          ["Postcode", props.postcode || "-"],
          ["Bins", binSummary(props.bins)],
          ["Plan", PLAN_LABELS[props.plan]],
          ...(props.collectionDay
            ? ([
                [
                  props.plan === "monthly" ? "Collection day" : "Clean day",
                  props.collectionDay,
                ],
              ] as [string, string][])
            : []),
          ["Total per visit", `£${props.totalPerClean}`],
        ]}
      />

      <Text style={{ margin: "18px 0 0", fontSize: 13, color: COLORS.muted }}>
        {props.plan === "one-off"
          ? "No card needed today. You pay by contactless card on the day of the clean."
          : "No card needed today. We'll set up payment after the first confirmed clean."}
      </Text>
    </EmailLayout>
  );
}

BookingCustomerEmail.PreviewProps = {
  reference: "WW-A1B2C3",
  firstName: "Hannah",
  postcode: "RG4 7AA",
  plan: "one-off",
  bins: { general: 1, recycling: 1, garden: 0, food: 0 },
  totalPerClean: 10,
  collectionDay: "Tuesday (bin day)",
} satisfies BookingCustomerProps;

export default BookingCustomerEmail;
