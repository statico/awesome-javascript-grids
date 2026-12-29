import { expect, test } from "bun:test";
import { statusOf } from "./status.ts";

const NOW = new Date("2026-12-28T12:00:00Z");
const nameOf = (evidence: Parameters<typeof statusOf>[0]) =>
  statusOf(evidence, NOW).name;

test("the newest commit or release decides", () => {
  expect(nameOf({ lastCommit: "2025-12-29T00:00:00Z" })).toBe("active");
  expect(nameOf({ lastCommit: "2025-12-28T00:00:00Z" })).toBe("quiet");
  expect(nameOf({ lastCommit: "2023-12-29T00:00:00Z" })).toBe("quiet");
  expect(nameOf({ lastCommit: "2023-12-28T00:00:00Z" })).toBe("unmaintained");
  expect(
    nameOf({ lastCommit: "2015-01-01T00:00:00Z", lastRelease: "2026-12-01" }),
  ).toBe("active");
  expect(nameOf({})).toBe("unknown");
});

test("an archived repository is unmaintained, unless there was a release since", () => {
  const archived = {
    archivedAt: "2026-11-15T00:00:00Z",
    lastCommit: "2026-11-14T00:00:00Z",
  };
  expect(statusOf(archived, NOW)).toEqual({
    name: "unmaintained",
    reason: "The repository was archived on Nov 15, 2026",
    lastActivity: archived.lastCommit,
  });
  expect(nameOf({ ...archived, lastRelease: "2026-10-01T00:00:00Z" })).toBe(
    "unmaintained",
  );
  expect(nameOf({ ...archived, lastRelease: "2026-12-01T00:00:00Z" })).toBe(
    "active",
  );
});

test("a statement by the project wins", () => {
  expect(
    nameOf({
      unmaintained: "https://example.com/",
      lastCommit: "2026-12-27T00:00:00Z",
    }),
  ).toBe("unmaintained");
});

test("missing data never makes a library unmaintained", () => {
  const old = { lastRelease: "2015-01-01T00:00:00Z" };
  expect(nameOf(old)).toBe("unmaintained");
  expect(nameOf({ ...old, incomplete: true })).toBe("unknown");
});
