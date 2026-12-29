import type { FeatureName } from "./features.ts";
import type { Library } from "./libraries.ts";

// The build and the browser share this file, so it must not import anything
// that needs Bun.

type Stats = {
  github?: { stars: number };
  npm?: { downloads: number };
  status?: { name: string };
};

const stars = ({ github }: Stats) => github?.stars ?? 0;
const downloads = ({ npm }: Stats) => npm?.downloads ?? 0;

export const isUnmaintained = ({ status }: Pick<Stats, "status">) =>
  status?.name === "unmaintained";

export const unmaintainedLast = (a: Stats, b: Stats) =>
  Number(isUnmaintained(a)) - Number(isUnmaintained(b));

type SortOption = {
  key: "popularity" | "stars" | "downloads";
  title: string;
  description?: string;
  fn: (a: Stats, b: Stats) => number;
};

/** The first one is the default. All of them put unmaintained libraries last. */
export const SortOptions: SortOption[] = [
  {
    key: "popularity",
    title: "Popularity",
    description: "GitHub stars + NPM downloads",
    fn: (a, b) =>
      unmaintainedLast(a, b) ||
      stars(b) + downloads(b) - stars(a) - downloads(a),
  },
  {
    key: "stars",
    title: "GitHub Stars",
    fn: (a, b) => unmaintainedLast(a, b) || stars(b) - stars(a),
  },
  {
    key: "downloads",
    title: "NPM Weekly Downloads",
    fn: (a, b) => unmaintainedLast(a, b) || downloads(b) - downloads(a),
  },
];

export type Filterable = {
  frameworks: string[];
  features: string[];
  license: string;
  status?: { name: string };
};

/** An empty framework or license matches everything. */
export type Filters = {
  framework: string;
  features: string[];
  license: string;
  hideUnmaintained: boolean;
};

export const matches = (item: Filterable, filters: Filters) =>
  (!filters.framework || item.frameworks.includes(filters.framework)) &&
  (!filters.license || item.license === filters.license) &&
  !(filters.hideUnmaintained && isUnmaintained(item)) &&
  filters.features.every((name) => item.features.includes(name));

export const isPremium = (note: string) => /premium/i.test(note);

// Missing features first, then plain support, then notes, then premium.
const rank = (value: boolean | string | undefined) => {
  if (!value) return 0;
  if (value === true) return 1;
  return isPremium(value) ? 3 : 2;
};

export const sortedFeatureNames = (features: Library["features"]) =>
  (Object.keys(features) as FeatureName[]).sort(
    (a, b) => rank(features[a]) - rank(features[b]) || a.localeCompare(b),
  );

export const resultsText = (shown: number, hidden: number) =>
  `${shown} results${hidden ? ` (${hidden} unmaintained hidden)` : ""}`;
