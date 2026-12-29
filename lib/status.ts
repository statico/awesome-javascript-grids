import { formatDate } from "./format.ts";

// Is anybody still working on a library? This is the only definition. The
// glossary shows these descriptions, so change them along with the rules.

const QUIET_YEARS = 1;
const UNMAINTAINED_YEARS = 3;

export const Statuses = {
  active: {
    title: "Active",
    description: "The last commit or npm release is less than a year old.",
  },
  quiet: {
    title: "Quiet",
    description:
      "The last commit or npm release is one to three years old. The library may be finished, or it may be fading, so look at its open issues first.",
  },
  unknown: {
    title: "Unknown",
    description:
      "There is no public repository or npm package to take dates from, so ask the vendor. Common for commercial libraries.",
  },
  unmaintained: {
    title: "Unmaintained",
    description:
      "The GitHub repository is archived, or there was no commit or npm release for three years, or the project itself says that it is no longer maintained. A release after the repository was archived counts as maintenance. These libraries are hidden by default and listed last.",
  },
};

export type StatusName = keyof typeof Statuses;
export type Status = {
  name: StatusName;
  reason: string;
  /** The last commit or npm release, in ISO 8601. */
  lastActivity?: string;
};

type Evidence = {
  /** Where the project says that it is no longer maintained. */
  unmaintained?: string;
  /** Dates in ISO 8601, all in UTC, so they sort as text. */
  archivedAt?: string | null;
  lastCommit?: string | null;
  lastRelease?: string | null;
  /** A request failed, so there may be newer dates than these. */
  incomplete?: boolean;
};

export const statusOf = (evidence: Evidence, now: Date): Status => {
  const { archivedAt, lastCommit, lastRelease } = evidence;
  const latest = [lastCommit ?? "", lastRelease ?? ""].sort()[1];
  const is = (name: StatusName, reason: string): Status => ({
    name,
    reason,
    lastActivity: latest || undefined,
  });
  const yearsAgo = (years: number) => {
    const date = new Date(now);
    date.setUTCFullYear(date.getUTCFullYear() - years);
    return date.toISOString();
  };

  if (evidence.unmaintained) {
    return is("unmaintained", "The project says so itself");
  }
  const releasedSince = lastRelease && archivedAt && lastRelease > archivedAt;
  if (archivedAt && !releasedSince) {
    return is(
      "unmaintained",
      `The repository was archived on ${formatDate(archivedAt)}`,
    );
  }
  if (latest > yearsAgo(QUIET_YEARS)) {
    return is("active", `Last commit or release on ${formatDate(latest)}`);
  }
  // Never call a library dead because an API was down.
  if (evidence.incomplete) return is("unknown", "GitHub or npm did not answer");
  if (!latest) return is("unknown", "No public commits or npm releases");
  return is(
    latest > yearsAgo(UNMAINTAINED_YEARS) ? "quiet" : "unmaintained",
    `No commit or release since ${formatDate(latest)}`,
  );
};
