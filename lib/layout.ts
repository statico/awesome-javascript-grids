import { formatDate } from "./format.ts";
import { html, raw } from "./html.ts";
import { icon } from "./icons.ts";
import { type Page, Pages, REPO_URL } from "./site.ts";

// The header and the footer of every page. They look like a spreadsheet: the
// title is the selected cell, the pages are the tabs of its sheets, and the
// links at the bottom are in cells.

const TITLE = "Awesome JavaScript Grids";
const GUIDE_URL = `${REPO_URL}/blob/main/CONTRIBUTING.md`;

const tabs = [
  [Pages.home, "Compare"],
  [Pages.list, "All libraries"],
  [Pages.glossary, "Glossary"],
] as const;

export const header = (page: Page, now: Date) =>
  html`<header class="header">
    <div class="masthead">
      <div class="heading">
        ${
          page === Pages.home
            ? html`<h1 class="title">${TITLE}</h1>`
            : html`<a class="title" href="/">${TITLE}</a>`
        }
        <span class="since">Since 2020</span>
      </div>
      <p>
        A curated list of JavaScript spreadsheet and data grid libraries,
        updated ${formatDate(now)}
      </p>
    </div>
    <div class="tools">
      <a
        class="button icon-button"
        href="${REPO_URL}"
        aria-label="GitHub project"
        title="GitHub project"
        >${icon("github")}</a
      >
      ${page === Pages.home && themeButton}
    </div>
    <nav class="tabs" aria-label="Pages">
      ${tabs.map(
        ([{ path }, text]) =>
          html`<a
            href="${path}"
            ${path === page.path && raw('aria-current="page"')}
            >${text}</a
          >`,
      )}
    </nav>
  </header>`;

// Only on the home page, as client.ts makes it work.
const themeButton = html`<button
  class="button icon-button theme-toggle"
  id="theme"
  type="button"
  aria-label="Toggle theme"
>
  ${icon("moon")}${icon("sun")}
</button>`;

const column = (title: string, links: [href: string, text: string][]) =>
  html`<div>
    <h2>${title}</h2>
    <ul>
      ${links.map(([href, text]) => html`<li><a href="${href}">${text}</a></li> `)}
    </ul>
  </div>`;

// Each column has the same number of links, so that no cell is missing.
export const footer = html`<footer class="footer">
  <div class="about">
    <p>
      The statistics come from GitHub, npm, Package Phobia,
      <a href="https://bundlejs.com/">bundlejs</a> and
      <a href="https://osv.dev/">OSV</a>, and are updated every week. The site
      is built with <a href="https://bun.com/">Bun</a> and hosted on
      <a href="https://vercel.com/">Vercel</a>.
    </p>
    <p>
      The list is in the public domain under
      <a href="${REPO_URL}/blob/main/LICENSE">CC0 1.0</a>, and the code has the
      <a href="${REPO_URL}/blob/main/LICENSE-CODE">MIT License</a>.
    </p>
  </div>
  <div class="sheet">
    ${column("Browse", [
      [Pages.home.path, "Compare"],
      [Pages.list.path, "All libraries"],
      [Pages.glossary.path, "Glossary"],
      ["/index.json", "Data as JSON"],
    ])}
    ${column("Contribute", [
      [`${REPO_URL}/issues/new?template=1-new-library.yml`, "Add a library"],
      [
        `${REPO_URL}/issues/new?template=2-library-edit.yml`,
        "Correct a library",
      ],
      [`${GUIDE_URL}#listing-criteria`, "Listing requirements"],
      [`${GUIDE_URL}#maintenance-status`, "Maintenance rules"],
    ])}
    ${column("For AI agents", [
      ["/llms.txt", "llms.txt"],
      ["/.well-known/agent-skills/jsgrids/SKILL.md", "Agent skill"],
      ["/AGENTS.md", "AGENTS.md"],
      ["/sitemap.md", "Site map"],
    ])}
    ${column("Credits", [
      ["https://packagephobia.com/", "Package Phobia"],
      ["https://lucide.dev/", "Lucide"],
      ["https://simpleicons.org/", "Simple Icons"],
      ["https://heropatterns.com/", "Hero Patterns"],
    ])}
  </div>
</footer>`;
