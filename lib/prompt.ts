import {
  type AgentResourceName,
  AgentResourceNames,
  AgentResources,
} from "./agents.ts";
import { type FeatureName, Features } from "./features.ts";
import { type FrameworkName, FrameworkTitles } from "./frameworks.ts";
import { SITE_URL } from "./site.ts";
import type { Filters } from "./sorting.ts";

const MAX_TITLES = 10;

/** What the "Copy prompt" button copies. The browser uses this file. */
export const promptFor = (filters: Filters, titles: string[]): string => {
  const { framework, license } = filters;
  const isAgentResource = (name: string): name is AgentResourceName =>
    AgentResourceNames.includes(name as AgentResourceName);
  const features = filters.features
    .filter((name) => !isAgentResource(name))
    .map((name) => Features[name as FeatureName].title);
  const resources = filters.features
    .filter(isAgentResource)
    .map((name) => AgentResources[name].title);

  const requirements = [
    framework === "vanilla"
      ? "Works without a framework"
      : framework &&
        `Works with ${FrameworkTitles[framework as FrameworkName]}`,
    features.length && `Has these features: ${features.join(", ")}`,
    resources.length && `Has these for AI agents: ${resources.join(", ")}`,
    license && `License: ${license}`,
  ].filter(Boolean);

  const more = titles.length - MAX_TITLES;
  const candidates =
    titles.slice(0, MAX_TITLES).join(", ") +
    (more > 0 ? `, and ${more} more` : "");

  return `Help me choose a JavaScript data grid or spreadsheet library for this project.

${
  requirements.length
    ? `It must meet these requirements:\n${requirements.map((r) => `- ${r}`).join("\n")}`
    : "Look at this project to find out which framework it uses, and ask me which features I need."
}

${titles.length ? `Libraries on jsgrids that match: ${candidates}.` : "No library on jsgrids matches all of that, so tell me which requirement to drop."}

1. Read ${SITE_URL}/index.md, or ${SITE_URL}/index.json for the same data as JSON. A note after a feature is a limitation, such as a paid tier.
2. Leave out libraries with the status Unmaintained. Warn me about Quiet and Unknown ones.
3. Recommend two or three, with the tradeoffs, license and cost. Wait for my choice before you install anything.
4. Run \`npm view <package> version\` for the current version. The list is only updated once a week.
5. If the library has an agent skill, an MCP server or an llms.txt, use that and not your memory of its API.
`;
};
