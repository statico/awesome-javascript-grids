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
        title: "Trend",
        description:
          "How the library's share of all NPM downloads changed in a year, from the last four weeks and four weeks about a year earlier. NPM as a whole grows quickly, so 0% means that the library grew as fast as NPM, and a library with a negative trend may still have more downloads than before. Packages with few downloads have no trend.",
      },
      {
        title: "Bundle Size",
        description:
          "What the main file of the latest version adds to a web page, with everything that it exports, minified and compressed, from bundlejs. Peer dependencies such as React do not count, and unused code may be left out of your own bundle. Some packages can't be measured this way.",
      },
      {
        title: "Install Size",
        description:
          "Disk space used by the package and all of its dependencies after installation, from Package Phobia. Users do not download this: see the bundle size.",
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
        title: "Closed Issues",
        description:
          "The share of all GitHub issues that are closed. Pull requests do not count, and neither do projects with fewer than 10 issues. Some projects close old issues automatically.",
      },
      {
        title: "Vulnerabilities",
        description:
          "Known security problems in the latest NPM version, from OSV. They are only shown if there are any. Dependencies are not checked.",
      },
      {
        title: "Last activity",
        description:
          "The last commit to the default branch on GitHub, or the last NPM release, whichever is newer.",
      },
    ],
  },
];
