import { join } from "node:path";
import { Glossary } from "./glossary.ts";
import { homePage } from "./home.ts";
import { html, type Html, raw } from "./html.ts";
import { iconSprite } from "./icons.ts";
import { footer, header } from "./layout.ts";
import type { Library } from "./libraries.ts";
import { type Page, Pages, REPO_URL, SITE_URL } from "./site.ts";
import { SortOptions, unmaintainedLast } from "./sorting.ts";
import { Statuses } from "./status.ts";

export const renderPages = async (
  libraries: Library[],
  now: Date,
): Promise<Record<string, string>> => {
  const { css, js } = await bundle();
  const sorted = libraries.toSorted(SortOptions[0].fn);

  const render = (page: Page, body: Html, mainEntity?: object) =>
    document(
      page,
      html`${header(page, now)}${body}`,
      css,
      jsonLd(page, now, mainEntity),
    ).text;

  const home = html`${homePage(sorted, now)}
    <script>
      ${raw(js)};
    </script>`;

  return {
    "index.html": render(Pages.home, home, {
      "@type": "ItemList",
      numberOfItems: sorted.length,
      itemListElement: sorted.map(({ title, homeUrl }, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: title,
        url: homeUrl ?? undefined,
      })),
    }),
    "list.html": render(
      Pages.list,
      listPage(libraries.toSorted(unmaintainedLast)),
    ),
    "glossary.html": render(Pages.glossary, glossaryPage),
  };
};

const bundle = async () => {
  const root = join(import.meta.dir, "..");
  const { outputs } = await Bun.build({
    entrypoints: [join(root, "client.ts"), join(root, "styles.css")],
    format: "iife",
    minify: true,
  });
  const text = async (extension: string) =>
    (await outputs.find(({ path }) => path.endsWith(extension))!.text()).trim();
  return { js: await text(".js"), css: await text(".css") };
};

// Runs before the first paint, so that a dark page does not flash white.
const THEME_SCRIPT = raw(
  `<script>{const m=matchMedia("(prefers-color-scheme:dark)"),f=()=>{let t;try{t=localStorage.theme}catch{}document.documentElement.classList.toggle("dark",t=="dark"||t!="light"&&m.matches)};f();m.onchange=onstorage=f}</script>`,
);

const document = (page: Page, body: Html, css: string, jsonLd: Html) => {
  const { title, description } = Pages.home; // Social tags are for the site.
  const image = `${SITE_URL}/jsgrids.png?v=2`; // Drawn by cards.ts
  return html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${page.title}</title>
        <meta name="description" content="${page.description}" />
        <meta name="robots" content="index,follow" />
        <link
          rel="canonical"
          href="${new URL(page.path, SITE_URL).href.replace(/\/$/, "")}"
        />
        <link
          rel="alternate"
          type="text/markdown"
          href="${SITE_URL}${page.markdownPath}"
        />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}" />
        <meta property="og:url" content="${SITE_URL}" />
        <meta property="og:site_name" content="Awesome JavaScript Grids" />
        <meta property="og:image" content="${image}" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta
          property="og:image:alt"
          content="Awesome JavaScript Grids, a curated list of JavaScript spreadsheet and data grid libraries, with a table of the frameworks that they work with"
        />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:site" content="Awesome JavaScript Grids" />
        <meta name="twitter:creator" content="@statico" />
        <meta name="twitter:title" content="${title}" />
        <meta name="twitter:description" content="${description}" />
        <meta name="twitter:image" content="${image}" />
        <meta name="twitter:url" content="${SITE_URL}" />
        ${THEME_SCRIPT}
        <style>
          ${raw(css)}
        </style>
        <noscript
          ><style>
            .filters,
            .theme-toggle {
              display: none;
            }
            .card[hidden] {
              display: flex !important;
            }
          </style></noscript
        >
        ${jsonLd}
      </head>
      <body>
        ${iconSprite}${body}${footer}
      </body>
    </html> `;
};

const jsonLd = (page: Page, now: Date, mainEntity?: object) => {
  const url = SITE_URL + page.path;
  const crumbs = page === Pages.home ? [page] : [Pages.home, page];
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: page.title,
        description: page.description,
        dateModified: now.toISOString(),
        mainEntity,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map(({ name, path }, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name,
          item: SITE_URL + path,
        })),
      },
    ],
  };
  // Escape "<" so that library data can't close the script tag.
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  return html`<script type="application/ld+json">
    ${raw(json)}
  </script>`;
};

const listPage = (libraries: Library[]) =>
  html`<div class="page">
    <h1>All Libraries</h1>
    <h2>Links</h2>
    <div class="table-scroll">
      <table class="links">
        <thead>
          <tr>
            <th>Name</th>
            <th>ID</th>
            <th>Status</th>
            <th>Source</th>
            <th>Home</th>
            <th>Demo</th>
            <th>NPM</th>
            <th>Package Phobia</th>
          </tr>
        </thead>
        <tbody>
          ${libraries.map(
            ({
              id,
              title,
              status,
              homeUrl,
              demoUrl,
              github,
              npm,
              packagephobia,
            }) =>
              html`<tr>
                <td>${title}</td>
                <td>${id}</td>
                <td>${status && Statuses[status.name].title}</td>
                ${[
                  github?.url,
                  homeUrl,
                  demoUrl,
                  npm?.url,
                  packagephobia?.url,
                ].map(
                  (url) =>
                    html`<td>${url && html`<a href="${url}">Link</a>`}</td>`,
                )}
              </tr> `,
          )}
        </tbody>
      </table>
    </div>
    <h2 class="about">About this list</h2>
    <p>
      To compare features, licenses, and popularity, use the
      <a href="/">searchable list</a>. To add or correct a library, see the
      <a href="${REPO_URL}#contributing">contributing guide</a>.
    </p>
  </div>`;

const glossaryPage = html`<div class="page glossary">
  <h1>Glossary</h1>
  <p class="intro">${Pages.glossary.description}</p>
  ${Glossary.map(
    (section) =>
      html`<h2>${section.title}</h2>
        <dl>
          ${section.terms.map(
            ({ title, description }) =>
              html`<div>
                <dt>${title}</dt>
                <dd>${description}</dd>
              </div> `,
          )}
        </dl>`,
  )}
</div>`;
