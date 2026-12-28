import {
  afterEach,
  beforeEach,
  expect,
  mock,
  setSystemTime,
  spyOn,
  test,
} from "bun:test";
import { mkdtemp, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { filesize } from "./format.ts";
import { Http } from "./http.ts";
import type { Library } from "./libraries.ts";
import { addStats, lastPage } from "./stats.ts";

const HOUR = 60 * 60 * 1000;
const CONTRIBUTORS = "https://api.github.com/repos/new/name/contributors";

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
        issues: { totalCount: 3 },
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
    "https://api.npmjs.org": () => Response.json({ downloads: 6 }),
    "https://packagephobia.com": () => Response.json({ install: { bytes: 7 } }),
    "https://api.npms.io": () =>
      Response.json({ score: { final: 0.081, detail: { maintenance: 1 } } }),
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
  expect(first.http.requests).toBe(5);
  expect(first.result).toMatchObject({
    github: { stars: 1, forks: 2, openIssues: 7, contributors: 5 },
    npm: { downloads: 6 },
    packagephobia: { installSize: 7 },
    npms: { quality: 9, maintenance: 100, dependencies: 0 },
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
  expect(http.failures).toHaveLength(5);
  expect(http.requests).toBe(15); // Three attempts each
});

test("one failed API does not lose the library", async () => {
  routes["https://api.npms.io"] = status(500);
  routes[CONTRIBUTORS] = status(403);
  const { result } = await build();
  expect(result.npms).toBeUndefined();
  expect(result.github).toMatchObject({ stars: 1 });
  expect(result.github?.contributors).toBeUndefined();
  expect(urls.filter((url) => url.startsWith(CONTRIBUTORS))).toHaveLength(1);
});

test("nothing from GitHub or npm at all fails the build", async () => {
  delete process.env.GITHUB_TOKEN;
  await expect(
    addStats(new Http(cacheDir), [{ ...library, npmPackage: null }]),
  ).rejects.toThrow("GITHUB_TOKEN is not set");
  process.env.GITHUB_TOKEN = "test-token";
  routes["https://api.npmjs.org"] = status(500);
  await expect(build()).rejects.toThrow("No npm data for any library");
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
  routes["https://api.npms.io"] = () => {
    if (++attempts > 1) return Response.json({ score: null });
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
  const [file] = await readdir(join(cacheDir, "npm"));
  await writeFile(join(cacheDir, "npm", file), '{"time": 17');
  const { result, http } = await build();
  expect(result.npm?.downloads).toBe(6);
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

test("asks a host that blocks robots only once a day", async () => {
  routes["https://packagephobia.com"] = status(429, {
    "x-vercel-mitigated": "challenge",
  });
  const { result } = await build();
  expect(result.packagephobia?.installSize).toBeNull();
  expect((await build()).http.requests).toBe(0);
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
