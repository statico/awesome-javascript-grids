import { Http, HttpError } from "./http.ts";
import type { Library } from "./libraries.ts";

type Repo = {
  name: string;
  url: string;
  stars: number;
  forks: number;
  openIssues: number;
};
type Npms = { quality: number; maintenance: number; dependencies: number };

// Both are well below the API limits. Bigger GraphQL queries risk a timeout.
const REPOS_PER_QUERY = 50;
const PACKAGES_PER_REQUEST = 100;

/** Adds statistics to the libraries. Leaves out what is not available. */
export const addStats = async (
  http: Http,
  libraries: Library[],
): Promise<Library[]> => {
  const repoNames = libraries.flatMap((l) => l.githubRepo ?? []);
  const packages = libraries.flatMap((l) => l.npmPackage ?? []);

  // Checked here because the cache would hide it.
  if (repoNames.length > 0 && !process.env.GITHUB_TOKEN) {
    throw new Error(
      "GITHUB_TOKEN is not set. Add it to .env.local, or on Vercel to the environment variables of the project.",
    );
  }

  const [[repos, contributors], downloads, installSizes, npms] =
    await Promise.all([
      getRepos(http, repoNames).then(async (repos) => {
        requireSome(http, "github", repoNames, repos);
        const names = [...repos.values()].flatMap((r) => r?.name ?? []);
        return [repos, await getContributors(http, names)] as const;
      }),
      getDownloads(http, packages),
      getInstallSizes(http, packages),
      getNpms(http, packages),
    ]);

  requireSome(http, "npm", packages, downloads);

  return libraries.map((library) => {
    const { id, githubRepo, npmPackage } = library;
    const result = { ...library };

    const repo = githubRepo ? repos.get(githubRepo) : undefined;
    if (repo) {
      const { name, ...stats } = repo;
      result.github = {
        ...stats,
        contributors: contributors.get(name) ?? undefined,
      };
      if (name !== githubRepo) {
        console.warn(`data/${id}.yml: ${githubRepo} has moved to ${name}`);
      }
    } else if (repo === null) {
      console.warn(`data/${id}.yml: ${githubRepo} is not on GitHub`);
    }

    if (npmPackage) {
      const url = `https://www.npmjs.com/package/${npmPackage}`;
      const count = downloads.get(npmPackage);
      if (count != null) result.npm = { url, downloads: count };

      result.packagephobia = {
        url: `https://packagephobia.com/result?p=${npmPackage}`,
        installSize: installSizes.get(npmPackage) ?? null,
      };

      const scores = npms.get(npmPackage);
      if (scores) {
        result.npms = {
          ...scores,
          qualityUrl: "https://npms.io/about",
          dependenciesUrl: `${url}?activeTab=dependencies`,
        };
      }
    }
    return result;
  });
};

// A gap here and there is fine, but if a source has nothing at all, it is down
// or its API changed. Do not publish a site like that.
const requireSome = (
  http: Http,
  kind: string,
  ids: string[],
  values: Map<string, unknown>,
) => {
  if (ids.length > 0 && !ids.some((id) => values.get(id) != null)) {
    const failure = http.failures.find((f) => f.kind === kind);
    throw new Error(
      `No ${kind} data for any library, and none in the cache. ${failure?.problem ?? ""}`,
    );
  }
};

const github = (http: Http, path: string, init: RequestInit = {}) =>
  http.request(`https://api.github.com${path}`, {
    ...init,
    redirect: "error", // The token must not go to another host.
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` },
  });

const getRepos = (http: Http, names: string[]) =>
  http.cached<Repo>("github", names, REPOS_PER_QUERY, async (batch) => {
    const fields = batch.map((repo, i) => {
      const [owner, name] = repo.split("/").map((s) => JSON.stringify(s));
      return `r${i}: repository(owner: ${owner}, name: ${name}) { ...stats }`;
    });
    const query = `{ ${fields.join("\n")} }
      fragment stats on Repository {
        nameWithOwner url stargazerCount forkCount
        issues(states: OPEN) { totalCount }
        pullRequests(states: OPEN) { totalCount }
      }`;
    const res = await github(http, "/graphql", {
      method: "POST",
      body: JSON.stringify({ query }),
    });
    // GraphQL reports errors with status 200, next to the data that it did get.
    const { data, errors = [] } = (await res.json()) as {
      data?: Record<string, any>;
      errors?: { type?: string; path?: string[]; message: string }[];
    };
    if (!data) {
      throw new Error(`GitHub GraphQL: ${errors[0]?.message ?? "no data"}`);
    }
    const missing = new Set(
      errors.filter((e) => e.type === "NOT_FOUND").map((e) => e.path?.[0]),
    );

    const repos = new Map<string, Repo | null>();
    batch.forEach((name, i) => {
      const repo = data[`r${i}`];
      if (repo) {
        repos.set(name, {
          name: repo.nameWithOwner,
          url: repo.url,
          stars: repo.stargazerCount,
          forks: repo.forkCount,
          // The REST API and the GitHub site count pull requests as issues.
          openIssues: repo.issues.totalCount + repo.pullRequests.totalCount,
        });
      } else if (missing.has(`r${i}`)) {
        repos.set(name, null);
      }
    });
    return repos;
  });

// GraphQL has no contributor count, but the number of pages with one
// contributor per page is the same thing. Don't send If-None-Match: the ETag
// does not cover the Link header, so the count would never change.
const getContributors = (http: Http, names: string[]) =>
  http.cached<number>("contributors", names, 1, async ([name]) => {
    const res = await github(http, `/repos/${name}/contributors?per_page=1`);
    const body = await res.text(); // Empty for an empty repository
    const count =
      lastPage(res.headers.get("link")) ?? (body ? JSON.parse(body).length : 0);
    return new Map([[name, count]]);
  });

/** The page number of the rel="last" URL in a Link header. */
export const lastPage = (link: string | null): number | null => {
  const url = link?.match(/<([^>]+)>;\s*rel="last"/)?.[1];
  return url ? Number(new URL(url).searchParams.get("page")) || null : null;
};

const getDownloads = async (http: Http, names: string[]) => {
  const load = async (batch: string[]) => {
    const data = await getJson(
      http,
      `https://api.npmjs.org/downloads/point/last-week/${batch.join(",")}`,
    );
    // The response has another shape when it is about one package.
    const byName = batch.length === 1 ? { [batch[0]]: data } : data;
    return new Map<string, number | null>(
      batch.map((name) => [name, byName?.[name]?.downloads ?? null]),
    );
  };
  // Scoped packages cannot be requested in bulk.
  const [scoped, unscoped] = await Promise.all([
    http.cached<number>(
      "npm",
      names.filter((name) => name.startsWith("@")),
      1,
      load,
    ),
    http.cached<number>(
      "npm",
      names.filter((name) => !name.startsWith("@")),
      PACKAGES_PER_REQUEST,
      load,
    ),
  ]);
  return new Map([...scoped, ...unscoped]);
};

const getInstallSizes = (http: Http, names: string[]) =>
  http.cached<number>("packagephobia", names, 1, async ([name], old) => {
    try {
      const data = await getJson(
        http,
        `https://packagephobia.com/v2/api.json?p=${encodeURIComponent(name)}`,
      );
      return new Map([[name, data?.install?.bytes ?? null]]);
    } catch (err) {
      // It always answers 500 for a package that it can't install. Cache that,
      // or every build would wait for the retries.
      const isServerError = err instanceof HttpError && err.status === 500;
      if (isServerError && old.get(name) == null) {
        return new Map([[name, null]]);
      }
      throw err;
    }
  });

const getNpms = (http: Http, names: string[]) =>
  http.cached<Npms>("npms", names, 1, async ([name]) => {
    const data = await getJson(
      http,
      `https://api.npms.io/v2/package/${encodeURIComponent(name)}`,
    );
    const scores = data?.score && {
      quality: Math.ceil(data.score.final * 100),
      maintenance: Math.ceil(data.score.detail.maintenance * 100),
      dependencies: Object.keys(data.collected?.metadata?.dependencies ?? {})
        .length,
    };
    return new Map([[name, scores ?? null]]);
  });

/** Resolves to null if the URL does not exist. */
const getJson = async (http: Http, url: string): Promise<any> => {
  try {
    return await (await http.request(url)).json();
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return null;
    throw err;
  }
};
