import { expect, test } from "bun:test";
import { html, raw } from "./html.ts";
import type { Library } from "./libraries.ts";
import { renderPages } from "./pages.ts";

const EVIL = `"'><img src=x onerror=alert(1)></script><script>alert(1)</script>`;

const library: Library = {
  id: "evil",
  title: `Title ${EVIL}`,
  description: `Description ${EVIL}`,
  homeUrl: `https://example.com/${EVIL}`,
  demoUrl: null,
  githubRepo: null,
  npmPackage: null,
  license: `License ${EVIL}`,
  revenueModel: `Revenue ${EVIL}`,
  frameworks: { react: true, vue: `https://example.com/vue${EVIL}` },
  features: { sorting: `Premium ${EVIL}`, filtering: true, maintained: false },
};

test("html escapes everything except HTML", () => {
  const items = [EVIL, html`<b>${"&"}</b>`, raw("<hr>")];
  expect(
    html`<p title="${"\"'"}">${items}${null}${undefined}${false}${0}</p>`.text,
  ).toBe(
    `<p title="&quot;&#x27;">${Bun.escapeHTML(EVIL)}<b>&amp;</b><hr>0</p>`,
  );
});

test("library data can't add elements or attributes", async () => {
  const pages = await renderPages([library], new Date(0));

  for (const [name, page] of Object.entries(pages)) {
    const scripts: string[] = [];
    let current = "";
    new HTMLRewriter()
      .on("img, [onerror]", {
        element() {
          throw new Error(`${name} has an injected element`);
        },
      })
      .on("script", {
        element() {
          current = "";
        },
        text({ text, lastInTextNode }) {
          current += text;
          if (lastInTextNode) scripts.push(current);
        },
      })
      .transform(page);
    // The theme, the JSON-LD and, on the home page, client.ts.
    expect(scripts.length).toBe(name === "index.html" ? 3 : 2);
    expect(scripts).not.toContain("alert(1)");

    const jsonLd = JSON.parse(scripts[1]);
    if (name === "index.html") {
      const [item] = jsonLd["@graph"][0].mainEntity.itemListElement;
      expect(item.name).toBe(library.title);
    }
  }
});

test("cards and table rows are in the same order, most popular first", async () => {
  const withStars = (id: string, stars: number): Library => ({
    ...library,
    id,
    title: id,
    github: {
      url: `https://github.com/x/${id}`,
      stars,
      forks: 0,
      openIssues: 0,
      contributors: 1,
    } as Library["github"],
  });
  const { "index.html": page } = await renderPages(
    [withStars("few", 1), library, withStars("many", 2)],
    new Date(0),
  );
  const cards = [...page.matchAll(/id="card-(.+?)"/g)].map(([, id]) => id);
  expect(cards).toEqual(["many", "few", "evil"]);
  const rows = [...page.matchAll(/<th scope="row"><a[^>]*>(\w+)/g)];
  expect(rows.map(([, title]) => title)).toEqual(["many", "few", "Title"]);
});
