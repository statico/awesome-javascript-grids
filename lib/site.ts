import type { Metadata } from "next";

export const SITE_URL = "https://jsgrids.statico.io";

// Every HTML page, along with the Markdown version served to agents. When
// adding one, also add it to public/llms.txt and public/sitemap.md.
export const Pages = {
  home: {
    path: "/",
    markdownPath: "/index.md",
    name: "Home",
    title:
      "Awesome JavaScript Grids - Spreadsheet and data grid libraries for JavaScript",
    description:
      "A searchable list of popular spreadsheets and data grid libraries for JavaScript and TypeScript with framework (React, Vue, Angular, Svelte, Ember, jQuery, Vanilla JS), popularity, and feature information.",
  },
  list: {
    path: "/list",
    markdownPath: "/list.md",
    name: "All Libraries",
    title: "All Libraries - Awesome JavaScript Grids",
    description:
      "Complete list of JavaScript spreadsheet and data grid libraries",
  },
  glossary: {
    path: "/glossary",
    markdownPath: "/glossary.md",
    name: "Glossary",
    title: "Glossary - Awesome JavaScript Grids",
    description:
      "Definitions of the data grid features and metrics used to compare JavaScript spreadsheet and data grid libraries.",
  },
} as const;

export type Page = (typeof Pages)[keyof typeof Pages];

export const pageMetadata = (page: Page): Metadata => ({
  title: page.title,
  description: page.description,
  alternates: {
    canonical: page.path,
    types: { "text/markdown": page.markdownPath },
  },
});
