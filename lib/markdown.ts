import { filesize } from "filesize";
import { FeatureName, Features } from "./features";
import { FrameworkNames, FrameworkTitles } from "./frameworks";
import { LibraryInfo } from "./libraries";
import { sortedFeatureNames } from "./sorting";
import { Page, SITE_URL } from "./site";

// Bump when the structure of the Markdown pages changes.
const DOC_VERSION = "1.0.0";

export const markdownResponse = (page: Page, body: string): Response => {
  // JSON strings are valid YAML strings.
  const text = `---
title: ${JSON.stringify(page.title)}
description: ${JSON.stringify(page.description)}
doc_version: ${JSON.stringify(DOC_VERSION)}
last_updated: ${JSON.stringify(new Date().toISOString().slice(0, 10))}
---

${body.trim()}

## Sitemap

See [all pages](/sitemap.md), including the [glossary](/glossary.md) of features and metrics.
`;
  return new Response(text, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${SITE_URL}${page.path}>; rel="canonical"`,
      Vary: "Accept",
    },
  });
};

export const link = (title: string, url?: string | null) =>
  url ? `[${title}](${url})` : null;

export const tableRow = (cells: (string | null)[]) =>
  `| ${cells.map((c) => (c ?? "").replace(/\|/g, "\\|")).join(" | ")} |`;

const joined = (parts: (string | null | undefined | false)[], sep = ", ") =>
  parts.filter(Boolean).join(sep);

const count = (n: number | undefined, unit: string) =>
  n === undefined ? null : `${n.toLocaleString("en-US")} ${unit}`;

export const libraryToMarkdown = (info: LibraryInfo): string => {
  const { github, npm, npms, packagephobia } = info;
  const installSize = packagephobia?.installSize ?? -1;

  const frameworks = FrameworkNames.flatMap((name) => {
    const value = info.frameworks[name];
    if (!value) return [];
    const title = FrameworkTitles[name];
    return typeof value === "string"
      ? `${title} ([separate project](${value}))`
      : title;
  });

  const names = sortedFeatureNames(info.features);
  const features = names.flatMap((name: FeatureName) => {
    const value = info.features[name];
    if (!value) return [];
    const { title } = Features[name];
    return typeof value === "string" ? `${title} (${value})` : title;
  });
  const missing = names
    .filter((name) => !info.features[name] && Features[name].important)
    .map((name) => Features[name].title);

  const fields: [string, string][] = [
    [
      "Links",
      joined([
        link("Home", info.homeUrl),
        link("Demo", info.demoUrl),
        link("Source", github?.url),
        link("NPM", npm?.url),
      ]),
    ],
    ["Frameworks", joined(frameworks)],
    ["License", joined([info.license, info.revenueModel], "; ")],
    [
      "GitHub",
      joined([
        count(github?.stars, "stars"),
        count(github?.forks, "forks"),
        count(github?.openIssues, "open issues"),
        count(github?.contributors, "contributors"),
      ]),
    ],
    [
      "NPM",
      joined([
        count(npm?.downloads, "weekly downloads"),
        installSize >= 0 && `${filesize(installSize)} install size`,
        count(npms?.dependencies, "dependencies"),
        npms && `${npms.quality}% quality`,
        npms && `${npms.maintenance}% maintenance`,
      ]),
    ],
    ["Features", joined(features)],
    ["Not", joined(missing)],
  ];

  return joined(
    [
      `### ${info.title}`,
      info.description,
      fields
        .filter(([, value]) => value)
        .map(([name, value]) => `- ${name}: ${value}`)
        .join("\n"),
    ],
    "\n\n",
  );
};
