import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { type AgentResourceName, AgentResources } from "./agents.ts";
import { Features, type FeatureName } from "./features.ts";
import { FrameworkNames, type FrameworkName } from "./frameworks.ts";
import type { Status } from "./status.ts";

export type Library = {
  id: string;
  title: string;
  description: string;
  homeUrl: string | null;
  demoUrl: string | null;
  githubRepo: string | null;
  npmPackage: string | null;
  license: string | null;
  revenueModel: string | null;
  /** A string is the URL of a third-party wrapper. */
  frameworks: Partial<Record<FrameworkName, boolean | string>>;
  /** A string is a note, such as "Premium feature". */
  features: Partial<Record<FeatureName, boolean | string>>;
  /** URLs. */
  agents?: Partial<Record<AgentResourceName, string>>;
  /** The URL of a statement by the project that it is no longer maintained. */
  unmaintained?: string;

  // The rest is added by the build. Statistics are missing if they do not apply
  // or could not be fetched.
  status?: Status;
  github?: {
    url: string;
    stars: number;
    forks: number;
    openIssues: number;
    /** The share of all issues that are closed, from 0 to 1. */
    resolved?: number;
    contributors?: number;
  };
  npm?: {
    url: string;
    /** In the last week. */
    downloads: number;
    /** How its share of all npm downloads changed in a year. 0.4 is 40% more. */
    trend?: number;
    version?: string;
    dependencies?: number;
    /** Minified and compressed, in bytes. */
    bundleSize?: number;
    /** The ids on osv.dev, for this version. */
    vulnerabilities?: string[];
  };
  packagephobia?: { url: string; installSize: number | null };
};

const DATA_DIR = join(import.meta.dir, "../data");
const MAX_DESCRIPTION = 300;

/** Reads all libraries, or throws an error that lists every problem. */
export const readLibraries = async (dir = DATA_DIR): Promise<Library[]> => {
  const libraries: Library[] = [];
  const problems: string[] = [];

  for (const file of (await readdir(dir)).sort()) {
    if (file.startsWith(".")) continue; // .DS_Store and editor files
    if (!file.endsWith(".yml")) {
      problems.push(`data/${file}: the file name must end in .yml`);
      continue;
    }
    try {
      const text = await readFile(join(dir, file), "utf8");
      const data: any = Bun.YAML.parse(text);
      const found = [...findDuplicateKeys(text), ...validate(data)];
      problems.push(...found.map((problem) => `data/${file}: ${problem}`));
      if (found.length === 0) {
        const description = data.description.trim();
        libraries.push({ id: file.slice(0, -4), ...data, description });
      }
    } catch (err) {
      problems.push(
        `data/${file}: ${err instanceof Error ? err.message : err}`,
      );
    }
  }

  if (problems.length > 0) throw new Error(problems.join("\n"));
  return libraries;
};

type Check = (value: unknown) => string | false; // What is wrong, if anything

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Other protocols, such as javascript:, would be a security problem in links.
const isUrl = (value: unknown) =>
  typeof value === "string" &&
  /^https?:\/\/\S+$/i.test(value) &&
  URL.canParse(value);

const text: Check = (value) =>
  (typeof value !== "string" || !value.trim()) && "must be text";
const url: Check = (value) => !isUrl(value) && "must be an http(s) URL";
const matches =
  (pattern: RegExp, message: string): Check =>
  (value) =>
    !(typeof value === "string" && pattern.test(value)) && message;
const nullable =
  (check: Check): Check =>
  (value) => {
    const problem = value !== null && check(value);
    return problem && `${problem} or null`;
  };

const FIELDS: Record<string, Check> = {
  title: text,
  description: (value) =>
    text(value) ||
    (String(value).trim().length > MAX_DESCRIPTION &&
      `must be at most ${MAX_DESCRIPTION} characters`),
  homeUrl: nullable(url),
  demoUrl: nullable(url),
  githubRepo: nullable(
    matches(/^[\w.-]+\/[\w.-]+$/, "must look like owner/repo"),
  ),
  npmPackage: nullable(
    matches(/^(@[\w.~-]+\/)?[\w.~-]+$/, "must be an npm package name"),
  ),
  license: nullable(text),
  revenueModel: nullable(text),
  frameworks: (value) => !isObject(value) && "must contain frameworks",
  features: (value) => !isObject(value) && "must contain features",
};

const OPTIONAL_FIELDS: Record<string, Check> = {
  agents: (value) => !isObject(value) && "must contain agent resources",
  unmaintained: url,
};

export const validate = (data: unknown): string[] => {
  if (!isObject(data)) return ["must contain fields such as title"];
  const problems: string[] = [];

  for (const [field, check] of Object.entries(FIELDS)) {
    const problem = field in data ? check(data[field]) : "is missing";
    if (problem) problems.push(`${field}: ${problem}`);
  }
  for (const [field, value] of Object.entries(data)) {
    if (Object.hasOwn(FIELDS, field)) continue;
    const problem = Object.hasOwn(OPTIONAL_FIELDS, field)
      ? OPTIONAL_FIELDS[field](value)
      : "unknown field";
    if (problem) problems.push(`${field}: ${problem}`);
  }

  const frameworks = isObject(data.frameworks) ? data.frameworks : {};
  for (const [name, value] of Object.entries(frameworks)) {
    if (!FrameworkNames.includes(name as FrameworkName)) {
      problems.push(`frameworks.${name}: unknown framework`);
    } else if (typeof value !== "boolean" && !isUrl(value)) {
      problems.push(
        `frameworks.${name}: must be true, false or an http(s) URL`,
      );
    }
  }

  const agents = isObject(data.agents) ? data.agents : {};
  for (const [name, value] of Object.entries(agents)) {
    const problem = Object.hasOwn(AgentResources, name)
      ? url(value)
      : "unknown agent resource";
    if (problem) problems.push(`agents.${name}: ${problem}`);
  }

  const features = isObject(data.features) ? data.features : {};
  for (const [name, value] of Object.entries(features)) {
    if (!Object.hasOwn(Features, name)) {
      problems.push(`features.${name}: unknown feature`);
    } else if (typeof value !== "boolean" && typeof value !== "string") {
      problems.push(`features.${name}: must be true, false or a note`);
    }
  }
  return problems;
};

// Bun.YAML silently uses the last one.
const findDuplicateKeys = (text: string): string[] => {
  const seen = new Set<string>();
  const problems: string[] = [];
  let section = "";
  for (const [, indent, , name] of text.matchAll(/^( *)(["']?)(\w+)\2 *:/gm)) {
    if (!indent) section = name;
    else if (section === "description") continue; // Text, not keys
    const key = indent ? `${section}.${name}` : name;
    if (seen.has(key)) problems.push(`${key}: is there more than once`);
    seen.add(key);
  }
  return problems;
};
