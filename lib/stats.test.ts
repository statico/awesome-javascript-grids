import {
  afterEach,
  beforeEach,
  expect,
  mock,
  setSystemTime,
  spyOn,
  test,
} from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { filesize } from "./format.ts";
import { Http } from "./http.ts";
import type { Library } from "./libraries.ts";
import { addStats, lastPage, summarize } from "./stats.ts";

const HOUR = 60 * 60 * 1000;
const CONTRIBUTORS = "https://api.github.com/repos/new/name/contributors";

// 20 downloads a day a year ago, and 30 a day now
const YEAR = Array.from({ length: 365 }, (_, i) => ({
  downloads: i < 100 ? 20 : 30,
}));

const library: Library = {
  id: "test",
  title: "Test",
  description: "Test",
  homeUrl: null,
  demoUrl: null,
  githubRepo: "old/name",
  npmPackage: "test-grid",
  license: null,
  revenueModel: null,
  frameworks: {},
  features: {},
};

const graphql = (stars: number) => () =>
  Response.json({
    data: {
      r0: {
        nameWithOwner: "new/name",
        url: "https://github.com/new/name",
        stargazerCount: stars,
        forkCount: 2,
        archivedAt: null,
        defaultBranchRef: { target: { committedDate: "2020-01-01T00:00:00Z" } },
        issues: { totalCount: 3 },
        closedIssues: { totalCount: 9 },
        pullRequests: { totalCount: 4 },
      },
    },
  });
const status =
  (code: number, headers = {}) =>
  () =>
    new Response(null, { status: code, headers });

let cacheDir: string;
let routes: Record<string, (init: RequestInit) => Response>;
let urls: string[];

beforeEach(async () => {
  cacheDir = await mkdtemp(join(tmpdir(), "cache-"));
  process.env.GITHUB_TOKEN = "test-token";
  urls = [];
  routes = {
    "https://api.github.com/graphql": graphql(1),
    [CONTRIBUTORS]: () =>
      new Response("[{}]", {
        headers: {
          link: `<${CONTRIBUTORS}?per_page=1&page=2>; rel="next", <${CONTRIBUTORS}?per_page=1&page=5>; rel="last"`,
        },
      }),
    "https://api.npmjs.org/downloads/range/last-year/test-grid": () =>
      Response.json({ downloads: YEAR }),
    // All of npm: 20% more
    "https://api.npmjs.org": () =>
      Response.json({
        downloads: YEAR.map((_, i) => ({ downloads: i < 100 ? 1000 : 1200 })),
      }),
    "https://deno.bundlejs.com": () =>
      Response.json({ size: { rawCompressedSize: 8000 } }),
    "https://api.osv.dev": () => Response.json({ results: [{}] }),
    "https://packagephobia.com": () => Response.json({ install: { bytes: 7 } }),
    "https://registry.npmjs.org": () =>
      Response.json({
        "dist-tags": { latest: "2.0.0" },
        time: {
          modified: "2025-12-31T00:00:00Z",
          "1.0.1": "2025-11-01T00:00:00Z",
          "2.0.0": "2025-10-01T00:00:00Z",
        },
        versions: {
          "1.0.1": {},
          "2.0.0": { dependencies: { a: "1" }, dist: { attestations: {} } },
        },
      }),
  };
  spyOn(globalThis, "fetch").mockImplementation((async (
    url: string,
    init: RequestInit,
  ) => {
    urls.push(url);
    const headers = new Headers(init.headers);
    expect(headers.get("User-Agent")).toBe("https://jsgrids.statico.io");
    expect(headers.has("Authorization")).toBe(
      new URL(url).hostname === "api.github.com",
    );
    const key = Object.keys(routes).find((prefix) => url.startsWith(prefix));
    return routes[key!](init);
  }) as unknown as typeof fetch);
  setSystemTime(new Date("2026-01-01"));
  spyOn(Bun, "sleep").mockImplementation(async (ms) => {
    setSystemTime(new Date(Date.now() + Number(ms)));
  });
  spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  mock.restore();
  setSystemTime();
});

const build = async (http = new Http(cacheDir)) => {
  const [result] = await addStats(http, [library]);
  return { result, http };
};
const later = (ms: number) => setSystemTime(new Date(Date.now() + ms));

test("a second build within a day makes no requests", async () => {
  const first = await build();
  expect(first.http.requests).toBe(8);
  expect(first.result).toMatchObject({
    github: {
      stars: 1,
      forks: 2,
      openIssues: 7,
      resolved: 0.75,
      contributors: 5,
    },
    npm: {
      downloads: 210,
      trend: 0.25,
      version: "2.0.0",
      dependencies: 1,
      bundleSize: 8000,
      vulnerabilities: [],
    },
    features: { signed: true },
    packagephobia: { installSize: 7 },
    // Not "modified", which changes without a release.
    status: { name: "active", lastActivity: "2025-11-01T00:00:00Z" },
  });

  later(23 * HOUR);
  const second = await build();
  expect(second.http.requests).toBe(0);
  expect(second.result).toEqual(first.result);
});

test("old data is refreshed", async () => {
  await build();
  later(25 * HOUR);
  routes["https://api.github.com/graphql"] = graphql(100);
  routes[CONTRIBUTORS] = (init) => {
    // GitHub would answer 304 although the count in the Link header changed.
    expect(new Headers(init.headers).has("If-None-Match")).toBe(false);
    return new Response("[{}]", {
      headers: { link: `<${CONTRIBUTORS}?per_page=1&page=9>; rel="last"` },
    });
  };
  const { result, http } = await build();
  expect(result.github).toMatchObject({ stars: 100, contributors: 9 });
  expect(http.failures).toEqual([]);
  expect((await build()).http.requests).toBe(0);
});

test("old data is used when every API fails", async () => {
  const first = await build();
  later(25 * HOUR);
  for (const key of Object.keys(routes)) routes[key] = status(500);
  const { result, http } = await build();
  expect(result).toEqual(first.result);
  // Three attempts each. The bundle size is for a version, so it is still good.
  expect(http.failures).toHaveLength(7);
  expect(http.requests).toBe(21);
});

test("one failed API does not lose the library", async () => {
  routes["https://registry.npmjs.org"] = status(500);
  routes[CONTRIBUTORS] = status(403);
  const { result } = await build();
  expect(result.npm).toMatchObject({ downloads: 210, version: undefined });
  // The last commit is old, but there may be a new release.
  expect(result.status?.name).toBe("unknown");
  expect(result.github).toMatchObject({ stars: 1 });
  expect(result.github?.contributors).toBeUndefined();
  expect(urls.filter((url) => url.startsWith(CONTRIBUTORS))).toHaveLength(1);
});

test("warns if a library that needs no framework needs one", async () => {
  const warn = spyOn(console, "warn");
  const vanilla = { ...library, frameworks: { vanilla: true } };
  const buildWith = (latest: object) => {
    routes["https://registry.npmjs.org"] = () =>
      Response.json({
        "dist-tags": { latest: "1.0.0" },
        time: { "1.0.0": "2025-12-01T00:00:00Z" },
        versions: { "1.0.0": latest },
      });
    warn.mockClear();
    later(25 * HOUR);
    return addStats(new Http(cacheDir), [vanilla]);
  };
  const problem = "says that it needs no framework, but test-grid needs react";

  await buildWith({ peerDependencies: { react: "*", "react-dom": "*" } });
  expect(warn.mock.calls.flat().join()).toContain(problem);
  await buildWith({
    dependencies: { react: "*" },
    peerDependencies: { vue: "*" },
    peerDependenciesMeta: { vue: { optional: true } },
  });
  expect(warn.mock.calls.flat().join()).not.toContain("needs no framework");
});

test("nothing from GitHub or npm at all fails the build", async () => {
  delete process.env.GITHUB_TOKEN;
  await expect(
    addStats(new Http(cacheDir), [{ ...library, npmPackage: null }]),
  ).rejects.toThrow("GITHUB_TOKEN is not set");
  process.env.GITHUB_TOKEN = "test-token";
  delete routes["https://api.npmjs.org/downloads/range/last-year/test-grid"];
  routes["https://api.npmjs.org"] = status(500);
  await expect(build()).rejects.toThrow("No downloads data for any library");
});

test("a bad token fails the build, even with old data", async () => {
  await build();
  later(25 * HOUR);
  routes["https://api.github.com"] = status(401);
  delete routes["https://api.github.com/graphql"];
  await expect(build()).rejects.toThrow("token is wrong or has expired");
  delete process.env.GITHUB_TOKEN;
  await expect(build()).rejects.toThrow("GITHUB_TOKEN is not set");
});

test("a broken connection is retried", async () => {
  let attempts = 0;
  const respond = routes["https://registry.npmjs.org"];
  routes["https://registry.npmjs.org"] = (init) => {
    if (++attempts > 1) return respond(init);
    const body = new ReadableStream({
      pull: (controller) => controller.error(new Error("connection lost")),
    });
    return new Response(body);
  };
  const { http } = await build();
  expect(attempts).toBe(2);
  expect(http.failures).toEqual([]);
});

test("a corrupt cache file is fetched again", async () => {
  await build();
  const file = "test-grid.json";
  await writeFile(join(cacheDir, "downloads", file), '{"time": 17');
  const { result, http } = await build();
  expect(result.npm?.downloads).toBe(210);
  expect(http.requests).toBe(1);
});

test("waits for Retry-After, and gives up if it is too long", async () => {
  const http = new Http(cacheDir);
  const url = "https://example.com/";
  let responses = [status(429, { "retry-after": "20" }), status(200)];
  routes[url] = () => responses.shift()!();
  const start = Date.now();
  await http.request(url);
  expect(Date.now() - start).toBeGreaterThanOrEqual(20_000);

  responses = [status(429, { "retry-after": "3600" })];
  await expect(http.request(url)).rejects.toThrow("example.com: HTTP 429");
});

test("a bot challenge is not retried", async () => {
  routes["https://packagephobia.com"] = status(429, {
    "x-vercel-mitigated": "challenge",
  });
  const { result, http } = await build();
  expect(result.packagephobia?.installSize).toBeNull();
  expect(http.requests).toBe(8);
});

test("reads the last page from a Link header", () => {
  const url = "https://api.github.com/x?per_page=1&page=";
  expect(lastPage(`<${url}2>; rel="next", <${url}151>; rel="last"`)).toBe(151);
  expect(lastPage(`<${url}1>; rel="prev"`)).toBeNull();
  expect(lastPage(null)).toBeNull();
});

test("formats sizes like the filesize package did", () => {
  expect([0, 999, 1024, 999_995, 8_724_612].map(filesize)).toEqual([
    "0 B",
    "999 B",
    "1.02 kB",
    "1 MB",
    "8.72 MB",
  ]);
});

test("a package that Package Phobia cannot install is not retried", async () => {
  routes["https://packagephobia.com"] = status(500);
  const first = await build();
  expect(first.result.packagephobia?.installSize).toBeNull();
  expect((await build()).http.requests).toBe(0);
});

test("a package that bundlejs cannot bundle is tried again after a day", async () => {
  const respond = routes["https://deno.bundlejs.com"];
  routes["https://deno.bundlejs.com"] = status(503);
  const first = await build();
  expect(first.result.npm?.bundleSize).toBeUndefined();
  expect((await build()).http.requests).toBe(0);
  routes["https://deno.bundlejs.com"] = respond;
  later(25 * HOUR);
  expect((await build()).result.npm?.bundleSize).toBe(8000);
});

test("known vulnerabilities are reported", async () => {
  routes["https://api.osv.dev"] = (init) => {
    expect(String(init.body)).toContain("pkg:npm/test-grid@2.0.0");
    return Response.json({ results: [{ vulns: [{ id: "GHSA-1" }] }] });
  };
  const { result } = await build();
  expect(result.npm?.vulnerabilities).toEqual(["GHSA-1"]);
  expect(String(spyOn(console, "warn").mock.calls)).toContain("GHSA-1");
});

test("growth needs a year with enough downloads", () => {
  expect(summarize(Array(365).fill(10)).growth).toBeUndefined();
  expect(summarize(Array(100).fill(1000)).growth).toBeUndefined();
  expect(summarize(Array(365).fill(1000)).growth).toBe(1);
});
