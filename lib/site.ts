export const SITE_URL = "https://jsgrids.statico.io";
export const REPO_URL = "https://github.com/statico/awesome-javascript-grids";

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
      "A searchable list of spreadsheet and data grid libraries for JavaScript and TypeScript. Compare frameworks (React, Vue, Angular, Svelte, Solid, or none), features, popularity, maintenance status, and support for AI agents.",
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
      "Definitions of the data grid features, metrics, and maintenance status used to compare JavaScript spreadsheet and data grid libraries.",
  },
} as const;

export type Page = (typeof Pages)[keyof typeof Pages];
