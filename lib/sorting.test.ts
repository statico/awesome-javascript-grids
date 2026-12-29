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
  matches(grid, {
    framework: "",
    license: "",
    features: [],
    hideUnmaintained: true,
    ...filters,
  });

test("a library must match every filter", () => {
  expect(isShown({})).toBe(true);
  expect(isShown({ framework: "vue", license: "MIT License" })).toBe(true);
  expect(isShown({ framework: "svelte" })).toBe(false);
  expect(isShown({ license: "MIT" })).toBe(false);
  expect(isShown({ features: ["sorting", "filtering"] })).toBe(true);
  expect(isShown({ features: ["sorting", "pivots"] })).toBe(false);
  expect(isShown({ framework: "svelte", features: ["sorting"] })).toBe(false);
});

test("unmaintained libraries can be hidden", () => {
  const filters = { framework: "", license: "", features: [] };
  const dead = { ...grid, status: { name: "unmaintained" } };
  expect(matches(dead, { ...filters, hideUnmaintained: true })).toBe(false);
  expect(matches(dead, { ...filters, hideUnmaintained: false })).toBe(true);
});

test("sort orders cope with missing stats", () => {
  const items = [
    { id: "none" },
    { id: "npm", npm: { downloads: 50 } },
    { id: "both", github: { stars: 40 }, npm: { downloads: 20 } },
    { id: "github", github: { stars: 45 } },
    { id: "dead", github: { stars: 99 }, status: { name: "unmaintained" } },
  ];
  const order = SortOptions.map(({ key, fn }) => [
    key,
    items.toSorted(fn).map(({ id }) => id),
  ]);
  expect(Object.fromEntries(order)).toEqual({
    popularity: ["both", "npm", "github", "none", "dead"],
    stars: ["github", "both", "none", "npm", "dead"],
    downloads: ["npm", "both", "none", "github", "dead"],
  });
});

test("features go from missing to premium", () => {
  expect(
    sortedFeatureNames({
      sorting: "Premium only",
      pivots: "With a plugin",
      typescript: true,
      filtering: true,
      accessible: false,
    }),
  ).toEqual(["accessible", "filtering", "typescript", "pivots", "sorting"]);
});
