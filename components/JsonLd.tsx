import { Page, Pages, SITE_URL } from "@/lib/site";

type JsonLdProps = {
  page: Page;
  ts: string;
  mainEntity?: object;
};

export default function JsonLd({ page, ts, mainEntity }: JsonLdProps) {
  const url = SITE_URL + page.path;
  const crumbs: Page[] = page === Pages.home ? [page] : [Pages.home, page];
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: page.title,
        description: page.description,
        dateModified: ts,
        mainEntity,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((crumb, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: crumb.name,
          item: SITE_URL + crumb.path,
        })),
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      // Escape "<" so that library data can't close the script tag.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
