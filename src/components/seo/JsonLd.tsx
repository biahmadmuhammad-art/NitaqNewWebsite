import type { Thing, WithContext } from "schema-dts";

// Typed structured data. `<` is escaped so content from the CMS can't close the script tag.
export function JsonLd<T extends Thing>({ data }: { data: WithContext<T> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
