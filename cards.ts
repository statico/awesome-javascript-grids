import { join } from "node:path";
import { FrameworkNames } from "./lib/frameworks.ts";
import { html, raw } from "./lib/html.ts";
import { icon, iconSprite } from "./lib/icons.ts";
import { readLibraries } from "./lib/libraries.ts";

// Draws the preview images that other sites show with a link, in the style of
// the site. Run `bun cards.ts` after a change to the design. It needs macOS or
// Chrome. GitHub has no API for its image: upload it in the repository settings.
// For the other one, change the version in the URL in lib/pages.ts, because
// other sites keep the old image for a long time.

const CARDS = [
  { file: "public/jsgrids.png", width: 1200, height: 630 },
  { file: ".github/social-preview.png", width: 1280, height: 640 },
];
const ROWS = ["tanstack-table", "ag-grid", "virtua"];

const libraries = await readLibraries();
const rows = ROWS.map((id) => {
  const library = libraries.find((library) => library.id === id);
  if (!library) throw new Error(`data/${id}.yml does not exist`);
  return library;
});
const css = await Bun.file(join(import.meta.dir, "styles.css")).text();

const page = (width: number, height: number) =>
  html`<!doctype html>
    <meta charset="utf-8" />
    <style>
      ${raw(css)} body {
        display: flex;
        flex-direction: column;
        overflow: hidden;
        width: ${width}px;
        height: ${height}px;
      }
      .header {
        flex: none;
        zoom: ${width / 545};
        padding-top: 24px;
      }
      .header::before,
      .header::after {
        animation: none;
      }
      .tabs {
        margin-top: 20px;
      }
      table {
        flex: 1;
        display: grid;
        grid-template-rows: repeat(4, 1fr);
        padding: 0 34px;
        background: var(--page);
        font-size: 30px;
        font-weight: 600;
      }
      tbody {
        display: contents;
      }
      tr {
        display: grid;
        grid-template-columns: 1fr repeat(${FrameworkNames.length}, 104px);
        align-items: center;
      }
      tr + tr {
        border-top: 2px solid var(--table-border);
      }
      th {
        padding-left: 20px;
        text-align: left;
        font-weight: 600;
      }
      td {
        display: grid;
        place-items: center;
      }
      td .icon {
        width: 40px;
        height: 40px;
      }
    </style>
    ${iconSprite}
    <header class="header">
      <div class="masthead">
        <div class="heading">
          <h1 class="title">Awesome JavaScript Grids</h1>
          <span class="since">Since 2020</span>
        </div>
        <p>A curated list of JavaScript spreadsheet and data grid libraries</p>
      </div>
      <nav class="tabs"><a aria-current="page">jsgrids.statico.io</a></nav>
    </header>
    <table>
      <tr>
        <th>Works with</th>
        ${FrameworkNames.map((name) => html`<td>${icon(name)}</td>`)}
      </tr>
      ${rows.map(
        ({ title, frameworks }) =>
          html`<tr>
            <th>${title}</th>
            ${FrameworkNames.map(
              (name) =>
                html`<td>${frameworks[name] && icon("check", "check")}</td>`,
            )}
          </tr>`,
      )}
    </table>`.text;

for (const { file, width, height } of CARDS) {
  await using view = new Bun.WebView({ width, height });
  await view.navigate(
    `data:text/html;base64,${Buffer.from(page(width, height)).toString("base64")}`,
  );
  // Twice as large on a Retina display
  const image = new Bun.Image(await view.screenshot()).resize(width, height);
  await image.png({ compressionLevel: 9 }).write(join(import.meta.dir, file));
}
