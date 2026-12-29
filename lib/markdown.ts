import { join } from "node:path";
import { Features } from "./features.ts";
import { AgentResourceNames, AgentResources } from "./agents.ts";
import { change, count, filesize, percent } from "./format.ts";
import { FrameworkNames, FrameworkTitles } from "./frameworks.ts";
import { Glossary } from "./glossary.ts";
import type { Library } from "./libraries.ts";
import { type Page, Pages, SITE_URL } from "./site.ts";
import {
  isUnmaintained,
  sortedFeatureNames,
  SortOptions,
  unmaintainedLast,
} from "./sorting.ts";
import { Statuses } from "./status.ts";

// Bump when the structure of the Markdown pages or index.json changes.
const DOC_VERSION = "2.1.0";

const SKILL_PATH = "/.well-known/agent-skills/jsgrids/SKILL.md";

export const renderMachineFiles = async (
  libraries: Library[],
  now: Date,
): Promise<Record<string, string>> => ({
  "index.md": page(Pages.home, now, home(libraries)),
  "list.md": page(Pages.list, now, list(libraries)),
  "glossary.md": page(Pages.glossary, now, glossary()),
  "index.json": json(libraries, now),
  "sitemap.xml": sitemap(now),
  ".well-known/agent-skills/index.json": await skillIndex(),
});

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

const json = (libraries: Library[], now: Date) =>
  JSON.stringify({
    doc_version: DOC_VERSION,
    last_updated: isoDate(now),
    glossary: `${SITE_URL}/glossary.md`,
    libraries: libraries.toSorted(SortOptions[0].fn),
  });

const page = (page: Page, now: Date, body: string) =>
  // JSON strings are valid YAML strings.
  `---
title: ${JSON.stringify(page.title)}
description: ${JSON.stringify(page.description)}
doc_version: ${JSON.stringify(DOC_VERSION)}
last_updated: ${JSON.stringify(isoDate(now))}
---

${body}

## Sitemap

See [all pages](/sitemap.md), including the [glossary](/glossary.md) of features and metrics.
`;

const home = (libraries: Library[]) => {
  const sorted = libraries.toSorted(SortOptions[0].fn);
  const toSections = (libraries: Library[]) =>
    libraries.map(libraryToMarkdown).join("\n\n");
  return `# Awesome JavaScript Grids

A curated list of ${libraries.length} JavaScript spreadsheet and data grid libraries, sorted by popularity (GitHub stars plus weekly NPM downloads). "Not" lists the important features that a library lacks. Unmaintained libraries are at the end. For links only, see the [compact list](/list.md). For the same data as JSON, see [index.json](/index.json).

## Libraries

${toSections(sorted.filter((library) => !isUnmaintained(library)))}

## Unmaintained libraries

Do not start a new project with one of these. The [glossary](/glossary.md) has the rules.

${toSections(sorted.filter(isUnmaintained))}`;
};

const list = (libraries: Library[]) => {
  const header = [
    "Name",
    "ID",
    "Status",
    "Source",
    "Home",
    "Demo",
    "NPM",
    "Package Phobia",
  ];
  const rows = libraries
    .toSorted(unmaintainedLast)
    .map((library) => [
      library.title,
      library.id,
      library.status && Statuses[library.status.name].title,
      link("Source", library.github?.url),
      link("Home", library.homeUrl),
      link("Demo", library.demoUrl),
      link("NPM", library.npm?.url),
      link("Package Phobia", library.packagephobia?.url),
    ]);
  return `# All Libraries

For features, licenses, and popularity, see the [full comparison](/index.md).

${[header, header.map(() => "---"), ...rows].map(tableRow).join("\n")}`;
};

const glossary = () => `# Glossary

${Pages.glossary.description}

${Glossary.map(
  ({ title, terms }) =>
    `## ${title}\n\n${terms.map((t) => `- **${t.title}**: ${t.description}`).join("\n")}`,
).join("\n\n")}`;

// Statistics are refreshed on every build, so every page changes.
const sitemap = (now: Date) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.values(Pages)
  .map(
    ({ path }) => `<url>
<loc>${SITE_URL}${path}</loc>
<lastmod>${now.toISOString()}</lastmod>
</url>`,
  )
  .join("\n")}
</urlset>
`;

// Generated, rather than a file in public/, so the digest always matches.
const skillIndex = async () => {
  const skill = Bun.file(join(import.meta.dir, "../public", SKILL_PATH));
  const digest = new Bun.CryptoHasher("sha256")
    .update(await skill.bytes())
    .digest("hex");
  return JSON.stringify({
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: "jsgrids",
        type: "skill-md",
        description:
          "Compare and choose a JavaScript spreadsheet or data grid library by framework, features, license, popularity, maintenance status, and size.",
        url: SITE_URL + SKILL_PATH,
        digest: `sha256:${digest}`,
      },
    ],
  });
};

type Cell = string | null | undefined | false;

const link = (title: string, url?: string | null) =>
  url ? `[${title}](${url})` : null;

const tableRow = (cells: Cell[]) =>
  `| ${cells.map((c) => (c || "").replace(/\|/g, "\\|")).join(" | ")} |`;

const joined = (parts: Cell[], separator = ", ") =>
  parts.filter(Boolean).join(separator);

const amount = (n: number | undefined, unit: string) =>
  n === undefined ? null : `${count(n)} ${unit}`;

const libraryToMarkdown = (library: Library): string => {
  const { github, npm, packagephobia, status } = library;
  const installSize = packagephobia?.installSize ?? null;

  const frameworks = FrameworkNames.map((name) => {
    const value = library.frameworks[name];
    const title = FrameworkTitles[name];
    return typeof value === "string"
      ? `${title} ([separate project](${value}))`
      : value && title;
  });

  const names = sortedFeatureNames(library.features);
  const features = names.map((name) => {
    const value = library.features[name];
    const { title } = Features[name];
    return typeof value === "string" && value
      ? `${title} (${value})`
      : value && title;
  });
  const missing = names.map(
    (name) =>
      !library.features[name] &&
      Features[name].important &&
      Features[name].title,
  );

  const fields = {
    Security:
      npm?.vulnerabilities?.length &&
      `version ${npm.version} has known vulnerabilities: ${npm.vulnerabilities.join(", ")}`,
    Status: status && `${Statuses[status.name].title} (${status.reason})`,
    Links: joined([
      link("Home", library.homeUrl),
      link("Demo", library.demoUrl),
      link("Source", github?.url),
      link("NPM", npm?.url),
    ]),
    Frameworks: joined(frameworks),
    License: joined([library.license, library.revenueModel], "; "),
    GitHub: joined([
      amount(github?.stars, "stars"),
      amount(github?.forks, "forks"),
      amount(github?.openIssues, "open issues"),
      github?.resolved !== undefined &&
        `${percent(github.resolved)} of issues closed`,
      amount(github?.contributors, "contributors"),
    ]),
    NPM: joined([
      npm?.version && `version ${npm.version}`,
      amount(npm?.downloads, "weekly downloads"),
      npm?.trend !== undefined &&
        `${change(npm.trend)} share of all NPM downloads in a year`,
      npm?.bundleSize !== undefined &&
        `${filesize(npm.bundleSize)} bundle size (compressed)`,
      installSize !== null && `${filesize(installSize)} install size`,
      amount(npm?.dependencies, "dependencies"),
    ]),
    "For agents": joined(
      AgentResourceNames.map((name) =>
        link(AgentResources[name].title, library.agents?.[name]),
      ),
    ),
    Features: joined(features),
    Not: joined(missing),
  };

  const lines = Object.entries(fields)
    .filter(([, value]) => value)
    .map(([name, value]) => `- ${name}: ${value}`);
  return joined(
    [`### ${library.title}`, library.description, lines.join("\n")],
    "\n\n",
  );
};
