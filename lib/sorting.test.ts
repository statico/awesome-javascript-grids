import { expect, test } from "bun:test";
import {
  type Filterable,
  type Filters,
  matches,
  sortedFeatureNames,
  SortOptions,
} from "./sorting.ts";

const grid: Filterable = {
  frameworks: ["react", "vue"],
  features: ["sorting", "filtering"],
  license: "MIT License",
};
const isShown = (filters: Partial<Filters>) =>
  matches(grid, { framework: "", license: "", features: [], ...filters });

test("a library must match every filter", () => {
  expect(isShown({})).toBe(true);
  expect(isShown({ framework: "vue", license: "MIT License" })).toBe(true);
  expect(isShown({ framework: "svelte" })).toBe(false);
  expect(isShown({ license: "MIT" })).toBe(false);
  expect(isShown({ features: ["sorting", "filtering"] })).toBe(true);
  expect(isShown({ features: ["sorting", "pivots"] })).toBe(false);
  expect(isShown({ framework: "svelte", features: ["sorting"] })).toBe(false);
});

test("sort orders cope with missing stats", () => {
  const items = [
    { id: "none" },
    { id: "npm", npm: { downloads: 50 } },
    { id: "both", github: { stars: 40 }, npm: { downloads: 20 } },
    { id: "github", github: { stars: 45 } },
  ];
  const order = SortOptions.map(({ key, fn }) => [
    key,
    items.toSorted(fn).map(({ id }) => id),
  ]);
  expect(Object.fromEntries(order)).toEqual({
    popularity: ["both", "npm", "github", "none"],
    stars: ["github", "both", "none", "npm"],
    downloads: ["npm", "both", "none", "github"],
  });
});

test("features go from missing to premium", () => {
  expect(
    sortedFeatureNames({
      sorting: "Premium only",
      pivots: "With a plugin",
      typescript: true,
      filtering: true,
      maintained: false,
    }),
  ).toEqual(["maintained", "filtering", "typescript", "pivots", "sorting"]);
});
