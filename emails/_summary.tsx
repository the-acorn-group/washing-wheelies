import { Row, Column, Section } from "react-email";
import { COLORS } from "./_layout";

type Props = {
  rows: Array<[label: string, value: React.ReactNode]>;
};

export function Summary({ rows }: Props) {
  return (
    <Section
      style={{
        marginTop: 18,
        background: COLORS.cream,
        border: `1px solid ${COLORS.rule}`,
      }}
    >
      {rows.map(([label, value], i) => (
        <Row key={label} style={{ borderBottom: i < rows.length - 1 ? `1px solid ${COLORS.rule}` : undefined }}>
          <Column
            style={{
              padding: "10px 14px",
              width: 140,
              fontSize: 13,
              color: COLORS.muted,
              verticalAlign: "top",
            }}
          >
            {label}
          </Column>
          <Column
            style={{
              padding: "10px 14px",
              fontSize: 14,
              fontWeight: 500,
              color: COLORS.ink,
              verticalAlign: "top",
            }}
          >
            {value}
          </Column>
        </Row>
      ))}
    </Section>
  );
}
