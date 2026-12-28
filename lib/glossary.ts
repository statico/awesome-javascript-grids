import { FeatureNames, Features } from "./features.ts";

type Term = { title: string; description: string };

export const FeatureTerms: Term[] = FeatureNames.map((name) => Features[name]);

export const MetricTerms: Term[] = [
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
    title: "Quality Score",
    description: "The overall npms.io score for the package, as a percentage.",
  },
  {
    title: "Maintenance Score",
    description:
      "The npms.io maintenance score for the package, as a percentage.",
  },
];
