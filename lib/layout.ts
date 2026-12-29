import { html, raw } from "./html.ts";
import { icon } from "./icons.ts";
import { type Page, Pages, REPO_URL } from "./site.ts";

// The bar at the top and the footer, which are the same on every page.

const GUIDE_URL = `${REPO_URL}/blob/main/CONTRIBUTING.md`;

export const topBar = (page: Page) =>
  html`<div class="top-bar">
    <nav aria-label="Site">
      <a class="brand" href="/">jsgrids</a>
      ${[Pages.list, Pages.glossary].map(
        ({ path, name }) =>
          html`<a
            href="${path}"
            ${path === page.path && raw('aria-current="page"')}
            >${name}</a
          > `,
      )}
      <a class="roomy" href="${GUIDE_URL}">Contribute</a>
    </nav>
    <a href="${REPO_URL}" aria-label="GitHub project"
      >${icon("github")}<span class="roomy">GitHub</span></a
    >
    ${page === Pages.home && themeButton}
  </div>`;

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

export const footer = html`<footer class="footer">
  <div class="about">
    <h2>Awesome JavaScript Grids</h2>
    <p>
      A curated list of JavaScript spreadsheet and data grid libraries. The
      statistics come from GitHub, npm and Package Phobia, and are updated every
      week.
    </p>
    <p>
      The list is in the public domain under
      <a href="${REPO_URL}/blob/main/LICENSE">CC0 1.0</a>, and the code is under
      the <a href="${REPO_URL}/blob/main/LICENSE-CODE">MIT License</a>.
    </p>
  </div>
  ${column("Browse", [
    [Pages.home.path, "Compare libraries"],
    [Pages.list.path, "All libraries"],
    [Pages.glossary.path, "Glossary"],
    ["/index.json", "All data as JSON"],
  ])}
  ${column("For AI agents", [
    ["/llms.txt", "llms.txt"],
    ["/.well-known/agent-skills/jsgrids/SKILL.md", "Agent skill"],
    ["/AGENTS.md", "AGENTS.md"],
    ["/sitemap.md", "Site map in Markdown"],
  ])}
  ${column("Contribute", [
    [`${GUIDE_URL}#listing-criteria`, "Listing requirements"],
    [`${REPO_URL}/issues/new?template=1-new-library.yml`, "Add a library"],
    [`${REPO_URL}/issues/new?template=2-library-edit.yml`, "Correct a library"],
    [`${GUIDE_URL}#maintenance-status`, "Maintenance status rules"],
    [REPO_URL, "Source on GitHub"],
  ])}
  ${column("Made with", [
    ["https://bun.com/", "Bun"],
    ["https://vercel.com/", "Vercel"],
    ["https://packagephobia.com/", "Package Phobia"],
    ["https://lucide.dev/", "Lucide icons"],
    ["https://heropatterns.com/", "Hero Patterns"],
  ])}
</footer>`;
