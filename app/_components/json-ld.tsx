type Props = {
  data: object;
};

export function JsonLd({ data }: Props) {
  // Escape `<` to prevent any chance of breaking out of the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
