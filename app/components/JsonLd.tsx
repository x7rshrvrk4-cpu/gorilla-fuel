/** Renders schema.org JSON-LD. `<` is escaped so a string in the data can never close the script tag. */
export default function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

const BASE = "https://www.gorillafuel.ca";

/** BreadcrumbList: pass [name, path] pairs from the home page down to the current page. */
export function breadcrumbLd(crumbs: [string, string][]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, path], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: `${BASE}${path}`,
    })),
  };
}
