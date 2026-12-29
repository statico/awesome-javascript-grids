import { expect, test } from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readLibraries, validate } from "./libraries.ts";

const VALID = `title: Test Grid
homeUrl: https://example.com/
demoUrl: null
githubRepo: owner/repo
npmPackage: "@scope/test-grid"
license: MIT License
revenueModel: null
description: >
  Note: words with a colon are not fields here.
  Note: so they can be there twice.
frameworks:
  react: true
  vue: https://example.com/vue
features:
  sorting: true
  pivots: Premium feature
`;

const withField = (field: string, value: unknown) =>
  validate({ ...(Bun.YAML.parse(VALID) as object), [field]: value });

test("the files in data/ are valid", async () => {
  expect((await readLibraries()).length).toBeGreaterThan(90);
});

test("reports every problem in every file", async () => {
  const dir = await mkdtemp(join(tmpdir(), "data-"));
  const write = (name: string, text: string) =>
    writeFile(join(dir, name), text);
  await write("good.yml", VALID);
  await write(".DS_Store", "");
  await write("no-extension", VALID);
  await write("syntax.yml", "title: [1\nx: 2");
  await write("empty.yml", "");
  await write("twice.yml", `${VALID}  sorting: false\n  "pivots" : false\n`);
  await write(
    "many.yml",
    VALID.replace("title: Test Grid\n", "titel: Test Grid\n")
      .replace("owner/repo", "https://github.com/owner/repo")
      .replace("  sorting:", "  sortin:")
      .replace("  react: true", "  raect: true\n  svelte: maybe"),
  );

  const err = await readLibraries(dir).catch((err: Error) => err);
  expect((err as Error).message.split("\n")).toEqual([
    "data/empty.yml: must contain fields such as title",
    "data/many.yml: title: is missing",
    "data/many.yml: githubRepo: must look like owner/repo or null",
    "data/many.yml: titel: unknown field",
    "data/many.yml: frameworks.raect: unknown framework",
    "data/many.yml: frameworks.svelte: must be true, false or an http(s) URL",
    "data/many.yml: features.sortin: unknown feature",
    "data/no-extension: the file name must end in .yml",
    expect.stringMatching(/^data\/syntax\.yml: YAML Parse error/),
    "data/twice.yml: features.sorting: is there more than once",
    "data/twice.yml: features.pivots: is there more than once",
  ]);
});

test("rejects links that are not http(s)", () => {
  const problem = "must be an http(s) URL or null";
  expect(withField("homeUrl", "https://example.com")).toEqual([]);
  for (const url of ["javascript:alert(1)", "//example.com", "example.com"]) {
    expect(withField("homeUrl", url)).toEqual([`homeUrl: ${problem}`]);
    expect(withField("frameworks", { react: url })).toHaveLength(1);
  }
});

test("checks the optional fields", () => {
  const agents = { skill: "https://example.com/skill", mcp: true, mpc: "" };
  expect(withField("agents", agents)).toEqual([
    "agents.mcp: must be an http(s) URL",
    "agents.mpc: unknown agent resource",
  ]);
  expect(withField("agents", null)).toHaveLength(1);
  expect(withField("unmaintained", "https://example.com/")).toEqual([]);
  expect(withField("unmaintained", true)).toHaveLength(1);
});

test("limits the length of the description", () => {
  expect(withField("description", ` ${"x".repeat(300)}\n`)).toEqual([]);
  expect(withField("description", "x".repeat(301))).toEqual([
    "description: must be at most 300 characters",
  ]);
});
