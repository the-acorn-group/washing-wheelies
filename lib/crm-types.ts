// The booking's plan vocabulary, client-safe: the plans the postcode check
// offers and hands to Packed Day's form as its `plan` question's answer. The
// CRM itself lives in Packed Day now, which calls the monthly round
// "recurring".

export const CUSTOMER_PLANS = ["monthly", "one-off"] as const;
export type CustomerPlan = (typeof CUSTOMER_PLANS)[number];
