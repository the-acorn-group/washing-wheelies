import { Link, Text } from "react-email";
import { EmailLayout, COLORS } from "./_layout";

export type ResumeBookingProps = {
  url: string;
  postcode: string;
};

export function ResumeBookingEmail({ url, postcode }: ResumeBookingProps) {
  return (
    <EmailLayout
      eyebrow="Finish your booking"
      preview="Pick up your Washing Wheelies booking where you left off"
    >
      <Text style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>
        Your booking is saved.
      </Text>
      <Text style={{ margin: "0 0 18px" }}>
        Here&rsquo;s your link to pick up where you left off
        {postcode ? ` for ${postcode}` : ""}. It brings back everything you had
        entered, on any device.
      </Text>

      <Link
        href={url}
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

      <Text style={{ margin: "20px 0 0", fontSize: 13, color: COLORS.muted }}>
        If the button doesn&rsquo;t work, paste this into your browser:
        <br />
        {url}
      </Text>
    </EmailLayout>
  );
}

ResumeBookingEmail.PreviewProps = {
  url: "https://www.washingwheelies.co.uk/book/details?postcode=RG4+7AA&plan=one-off",
  postcode: "RG4 7AA",
} satisfies ResumeBookingProps;

export default ResumeBookingEmail;
