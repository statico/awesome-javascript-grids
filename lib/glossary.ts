import { AgentResources } from "./agents.ts";
import { FeatureNames, Features } from "./features.ts";
import { FrameworkTitles } from "./frameworks.ts";
import { Statuses } from "./status.ts";

type Section = {
  title: string;
  terms: { title: string; description: string }[];
};

export const Glossary: Section[] = [
  { title: "Features", terms: FeatureNames.map((name) => Features[name]) },
  {
    title: "Frameworks",
    terms: [
      {
        title: FrameworkTitles.vanilla,
        description:
          "The library works in a plain web page, with what is often called vanilla JavaScript. You do not have to add a framework or jQuery for it. The library may use one internally, if it comes with it.",
      },
    ],
  },
  { title: "For AI agents", terms: Object.values(AgentResources) },
  { title: "Maintenance status", terms: Object.values(Statuses) },
  {
    title: "Metrics",
    terms: [
      {
        title: "Popularity",
        description:
          "GitHub stars plus weekly NPM downloads. This is the default sort order.",
      },
      {
        title: "Weekly Downloads",
        description: "How many times NPM served the package in the last week.",
      },
      {
        title: "Install Size",
        description:
          "Disk space used by the package and all of its dependencies after installation, from Package Phobia. This is not the size of a browser bundle.",
      },
      {
        title: "Version",
        description:
          "The latest version on NPM when this site was built, which happens once a week. Run npm view <package> version for the current one.",
      },
      {
        title: "Dependencies",
        description:
          "How many other packages the NPM package depends on directly. Peer dependencies, such as a framework, do not count.",
      },
      {
        title: "Last activity",
        description:
          "The last commit to the default branch on GitHub, or the last NPM release, whichever is newer.",
      },
    ],
  },
];
