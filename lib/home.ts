import { AgentResourceNames, AgentResources } from "./agents.ts";
import { type FeatureName, FeatureNames, Features } from "./features.ts";
import { count, filesize, formatDate, formatMonth } from "./format.ts";
import { FrameworkNames, FrameworkTitles } from "./frameworks.ts";
import { html, raw } from "./html.ts";
import { icon, type IconName, iconSprite } from "./icons.ts";
import type { Library } from "./libraries.ts";
import {
  isPremium,
  isUnmaintained,
  resultsText,
  sortedFeatureNames,
  SortOptions,
} from "./sorting.ts";
import { Statuses } from "./status.ts";

// The home page. client.ts gives it life:
//
// - A button with a name and a value sets that filter.
// - data-tip marks an element with a tooltip. The text is the value of
//   data-tip, or the description of the feature, or the aria-label.

const REPO_URL = "https://github.com/statico/awesome-javascript-grids";

/** The libraries must be in the default sort order. */
export const homePage = (libraries: Library[], now: Date) =>
  html`${iconSprite}
    <header class="hero">
      <button
        class="button icon-button theme-toggle"
        id="theme"
        type="button"
        aria-label="Toggle theme"
      >
        ${icon("moon")}${icon("sun")}
      </button>
      ${githubCorner}
      <h1>Awesome JavaScript Grids</h1>
      <h2>A Curated List of JavaScript Spreadsheet and Data Grid Libraries</h2>
      <p>
        Last Update: ${formatDate(now)} -
        <a href="${REPO_URL}#contributing"
          >Contributions welcome! ${icon("external")}</a
        >
      </p>
    </header>
    <div class="content">
      ${filterBar(libraries)}
      <main>
        <div class="cards" id="cards">
          ${libraries.map((library) => card(library, now))}
        </div>
        <div class="table-scroll panel" id="table" hidden>
          ${table(libraries, now)}
        </div>
      </main>
    </div>
    <footer class="footer">
      ${footerLinks.map(([href, text]) => html`<div><a href="${href}">${text}</a></div> `)}
    </footer>
    <div class="tooltip" id="tooltip" role="tooltip" popover="manual">
      <p class="tooltip-title"></p>
      <p></p>
    </div>`;

const footerLinks = [
  [REPO_URL, "Help improve this list on GitHub"],
  ["https://bun.com/", "Built with Bun"],
  ["https://vercel.com", "Hosted on Vercel"],
  ["http://www.heropatterns.com", "Background from Hero Patterns"],
  ["https://packagephobia.com/", "Package sizes from Package Phobia"],
  ["/list", "View data as table"],
  ["/glossary", "Glossary of features and metrics"],
  ["/llms.txt", "Markdown for AI agents (llms.txt)"],
  ["/index.json", "All data as JSON"],
];

// From https://github.com/tholman/github-corners (MIT).
const githubCorner = raw(
  `<a class="github-corner" href="${REPO_URL}" aria-label="Open GitHub project"><svg width="80" height="80" viewBox="0 0 250 250"><path fill="#fff" d="M0 0l115 115h15l12 27 108 108V0z"/><path class="octo-arm" d="M128 109c-15-9-9-19-9-19 3-7 2-11 2-11-1-7 3-2 3-2 4 5 2 11 2 11-3 10 5 15 9 16"/><path d="M115 115s4 2 5 0l14-14c3-2 6-3 8-3-8-11-15-24 2-41 5-5 10-7 16-7 1-2 3-7 12-11 0 0 5 3 7 16 4 2 8 5 12 9s7 8 9 12c14 3 17 7 17 7-4 8-9 11-11 11 0 6-2 11-7 16-16 16-30 10-41 2 0 3-1 7-5 11l-12 11c-1 1 1 5 1 5z"/></svg></a>`,
);

// Filter bar

const filterBar = (libraries: Library[]) => {
  const licenses = new Set(libraries.map(({ license }) => license));
  const hidden = libraries.filter(isUnmaintained).length;
  return html`<nav class="filters">
    <div class="frameworks">
      ${shortAndLong("Show:", "Frameworks:")}${FrameworkNames.map(
        (name) =>
          html`<button
            class="button icon-button"
            type="button"
            name="framework"
            value="${name}"
            aria-pressed="false"
            aria-label="${FrameworkTitles[name]}"
            data-tip
          >
            ${icon(name)}
          </button>`,
      )}
    </div>
    <div class="line-break"></div>
    <div class="pickers">
      ${picker("features", "Features", "Any Feature", featureOptions)}
      ${picker("license", "License", "Any License", [
        option("license", "", "Any", undefined, true),
        ...[...licenses]
          .sort()
          .map((name) => name && option("license", name, name)),
      ])}
      ${picker(
        "sort",
        "Sort",
        `Sort by ${SortOptions[0].title}`,
        SortOptions.map(({ key, title, description }, i) =>
          option("sort", key, title, description, i === 0),
        ),
      )}
      <button
        class="button outline picker"
        id="copy-prompt"
        type="button"
        data-tip="Copy a prompt that asks your AI agent to choose a library, with these filters"
      >
        ${icon("ai")}<span aria-live="polite">Copy prompt</span>
      </button>
      <div class="views">
        ${viewButton("cards", "Cards view", true)}${viewButton("table", "Table view", false)}
      </div>
    </div>
    <div class="summary">
      <span class="results" role="status"
        >${resultsText(libraries.length - hidden, hidden)}</span
      >
      <label class="toggle" data-tip="${Statuses.unmaintained.description}">
        <input
          type="checkbox"
          id="hide-unmaintained"
          autocomplete="off"
          checked
        />Hide unmaintained
      </label>
    </div>
  </nav>`;
};

const shortAndLong = (short: string, long: string) =>
  html`<span class="short">${short}</span><span class="long">${long}</span>`;

const picker = (
  id: string,
  short: string,
  long: string,
  content: Parameters<typeof html>[1],
) =>
  html`<button
      class="button outline picker"
      type="button"
      popovertarget="${id}-menu"
      style="anchor-name: --${id}"
    >
      <span id="${id}-label">${shortAndLong(short, long)}</span
      >${icon("chevron")}
    </button>
    <div
      class="menu ${id}-menu"
      id="${id}-menu"
      role="dialog"
      aria-label="${short}"
      style="position-anchor: --${id}"
      popover
    >
      ${content}
    </div>`;

const option = (
  name: string,
  value: string,
  title: string,
  description?: string,
  pressed = false,
) =>
  html`<button
    class="option"
    type="button"
    name="${name}"
    value="${value}"
    aria-pressed="${String(pressed)}"
    ${pressed && raw("autofocus")}
  >
    ${icon("tick")}<span
      >${title}${description && html`<small>${description}</small>`}</span
    >
  </button>`;

const featureOption = (name: string, title: string, isFirst: boolean) =>
  html`<label
    ><input
      type="checkbox"
      name="feature"
      value="${name}"
      autocomplete="off"
      ${isFirst && raw("autofocus")}
    />${title}</label
  >`;

const featureOptions = html`<p>Choose one or more:</p>
  <div class="feature-options">
    ${FeatureNames.map((name, i) =>
      featureOption(name, Features[name].title, i === 0),
    )}
    <p>${icon("ai")}For AI agents:</p>
    ${AgentResourceNames.map((name) =>
      featureOption(name, AgentResources[name].title, false),
    )}
  </div>
  <button class="button secondary" id="reset" type="button" disabled>
    Reset
  </button>`;

const viewButton = (
  value: "cards" | "table",
  label: string,
  pressed: boolean,
) =>
  html`<button
    class="button icon-button"
    type="button"
    name="view"
    value="${value}"
    aria-pressed="${String(pressed)}"
    aria-label="${label}"
    data-tip
  >
    ${icon(value)}
  </button>`;

// Cards

type Metric = { value?: string | false; href?: string; tip?: string };

const metricsOf = (library: Library, now: Date) => {
  const { npmPackage, github, npm, packagephobia, status } = library;
  const version = npm?.version && `v${npm.version}`;
  const lastActivity = status?.lastActivity;
  return {
    stars: { value: github && count(github.stars), href: github?.url },
    downloads: { value: npm && count(npm.downloads), href: npm?.url },
    forks: { value: github && count(github.forks), href: github?.url },
    size: {
      value: packagephobia && formatSize(packagephobia.installSize),
      href: packagephobia?.url,
    },
    contributors: {
      value: github?.contributors !== undefined && count(github.contributors),
      href: github?.url,
    },
    issues: {
      value: github && count(github.openIssues),
      href: github && `${github.url}/issues`,
    },
    version: {
      value: version,
      tip: version && `${version} as of ${formatDate(now)}`,
      href: npm && `${npm.url}?activeTab=versions`,
    },
    dependencies: {
      value: npm?.dependencies !== undefined && count(npm.dependencies),
      href: `https://www.npmjs.com/package/${npmPackage}?activeTab=dependencies`,
    },
    activity: {
      value: lastActivity && formatMonth(lastActivity),
      tip:
        lastActivity && `Last commit or release on ${formatDate(lastActivity)}`,
      href: github ? `${github.url}/commits` : npm?.url,
    },
  } satisfies Record<string, Metric>;
};

const formatSize = (bytes: number | null) =>
  bytes === null ? "?? KB" : filesize(bytes);

const card = (library: Library, now: Date) => {
  const { title, homeUrl, demoUrl, github, githubRepo, npm, status } = library;
  const m = metricsOf(library, now);
  const frameworks = FrameworkNames.filter((name) => library.frameworks[name]);
  const agents = AgentResourceNames.filter((name) => library.agents?.[name]);
  const sourceUrl =
    github?.url ?? (githubRepo && `https://github.com/${githubRepo}`);
  return html`<article class="card" data-frameworks="${frameworks.join(" ")}" data-license="${library.license}" data-stars="${github?.stars ?? 0}" data-downloads="${npm?.downloads ?? 0}" data-status="${status?.name}"${isUnmaintained(library) && raw(" hidden")}>
<div class="card-title"><h3><a${href(homeUrl)} id="card-${library.id}">${title}</a></h3>
<div class="card-frameworks">${frameworks.map((name) => {
    const url = library.frameworks[name];
    const isThirdParty = typeof url === "string";
    const title =
      name === "vanilla" ? "use without a framework" : FrameworkTitles[name];
    const label = isThirdParty
      ? `Go to the separate solution for ${title}`
      : `Built-in support for ${title}`;
    return html`<a${href(isThirdParty ? url : homeUrl)}${isThirdParty && raw(' class="third-party"')} aria-label="${label}" data-tip>${icon(name)}</a>`;
  })}</div></div>
${
  status &&
  status.name !== "active" &&
  html`<p class="status ${status.name}">
    ${icon(status.name)}<span
      ><strong>${Statuses[status.name].title}.</strong> ${status.reason}.</span
    >
  </p>`
}
<p class="card-description">${library.description}</p>
<div class="metrics">
${metric("star", m.stars, "%s stars on GitHub")}
${metric("download", m.downloads, "%s downloads on NPM in the last week")}
${metric("fork", m.forks, "%s forks on GitHub")}
${metric("package", m.size, "Package install size is %s")}
${metric("users", m.contributors, "%s contributors on GitHub")}
${metric("issue", m.issues, "%s open issues on GitHub")}
${metric("version", m.version, "Version: %s")}
${metric("dependencies", m.dependencies, "%s dependencies")}
${metric("history", m.activity, "Last commit or release: %s")}
</div>
<ul class="features">${agents.map(
    (name) =>
      html`<li
        data-feature="${name}"
        data-tip="${AgentResources[name].description}"
      >
        ${icon("check", "check")}<span>${AgentResources[name].title}</span>
      </li>`,
  )}${sortedFeatureNames(library.features).map((name) =>
    feature(name, library.features[name]),
  )}</ul>
<div class="terms"><div>${icon("law")}<span>${library.license}</span></div><div>${icon("dollar")}<span>${library.revenueModel}</span></div></div>
<div class="card-links">
${agents.length > 0 && html`<div>${icon("ai")}<span>${agents.map((name) => link(library.agents![name]!, AgentResources[name].title))}</span></div>`}
<div>${icon("external")}<span>${demoUrl && link(demoUrl, "Demo")}${sourceUrl && link(sourceUrl, "Source")}${homeUrl && link(homeUrl, `Home page (${domainOf(homeUrl)})`)}</span></div>
</div>
</article>
`;
};

const href = (url: string | null) => url && html` href="${url}"`;

const link = (url: string, text: string) => html`<a href="${url}">${text}</a> `;

const domainOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

const metric = (
  name: IconName,
  { value, href, tip }: Metric,
  title: string,
) => {
  const label = tip || title.replace("%s", value || "unknown");
  const content = html`${icon(name)}<span>${value || "n/a"}</span>`;
  return value && href
    ? html`<a href="${href}" aria-label="${label}" data-tip>${content}</a>`
    : html`<span role="img" aria-label="${label}" data-tip>${content}</span>`;
};

const feature = (name: FeatureName, value?: boolean | string) => {
  const mark = markOf(name, value);
  return (
    mark &&
    html`<li data-feature="${name}" data-tip="${mark.note}">
      ${icon(mark.icon, mark.icon)}<span
        >${!value && "Not "}${Features[name].title}</span
      >
    </li>`
  );
};

const markOf = (name: FeatureName, value?: boolean | string) => {
  if (value === true) return { icon: "check", label: "Yes" } as const;
  if (value) {
    const icon = isPremium(value) ? "premium" : "info";
    return { icon, label: value, note: value } as const;
  }
  return Features[name].important
    ? ({ icon: "times", label: "No" } as const)
    : null;
};

// Table. The rows are in the same order as the cards.

const table = (libraries: Library[], now: Date) =>
  html`<table class="grid">
    <thead>
      <tr>
        <th>Library</th>
        ${metricHeading("star", "Stars", "GitHub Stars")}
        ${metricHeading("download", "Downloads", "NPM Downloads (weekly)")}
        ${metricHeading("package", "Size", "Package Install Size")}
        ${metricHeading("fork", "Forks", "GitHub Forks")}
        ${metricHeading("issue", "Issues", "Open GitHub Issues")}
        ${metricHeading("version", "Version", `Latest NPM version as of ${formatDate(now)}`)}
        ${metricHeading("history", "Status", "Is it still maintained?")}
        ${metricHeading("ai", "AI", "Agent skill, MCP server or llms.txt")}
        ${FeatureNames.map(
          (name) =>
            html`<th class="feature">
              <div data-feature="${name}" data-tip>
                <span class="wide">${Features[name].title}</span
                ><span class="narrow">${Features[name].abbreviation}</span>
              </div>
            </th>`,
        )}
      </tr>
    </thead>
    <tbody>
      ${libraries.map((library) => row(library, now))}
    </tbody>
  </table>`;

const metricHeading = (name: IconName, title: string, tip: string) =>
  html`<th class="metric">
    <div data-tip="${tip}" aria-label="${title}" role="img">
      ${icon(name, "narrow")}<span class="wide">${title}</span>
    </div>
  </th>`;

const row = (library: Library, now: Date) => {
  const { stars, downloads, size, forks, issues, version } = metricsOf(
    library,
    now,
  );
  const { status } = library;
  return html`<tr${isUnmaintained(library) && raw(" hidden")}><th scope="row"><a${href(library.homeUrl)}>${library.title}</a></th>${[
    stars,
    downloads,
    size,
    forks,
    issues,
    version,
  ].map(
    ({ value, href }) =>
      html`<td>${value ? html`<a href="${href}">${value}</a>` : "n/a"}</td>`,
  )}<td${status && html` data-tip="${status.reason}"`}>${status && html`<span class="status ${status.name}">${Statuses[status.name].title}</span>`}</td><td class="agents">${AgentResourceNames.map(
    (name) => {
      const url = library.agents?.[name];
      return url && html`<a href="${url}">${AgentResources[name].title}</a> `;
    },
  )}</td>${FeatureNames.map((name) => {
    const mark = markOf(name, library.features[name]);
    return mark
      ? html`<td data-tip="${mark.note}">
          <svg class="icon ${mark.icon}" role="img" aria-label="${mark.label}">
            <use href="#i-${mark.icon}" />
          </svg>
        </td>`
      : raw("<td></td>");
  })}</tr>
`;
};
