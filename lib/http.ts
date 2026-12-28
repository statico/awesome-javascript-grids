import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { SITE_URL } from "./site.ts";

// Vercel keeps .vercel/cache between builds.
const CACHE_DIR = join(import.meta.dir, "../.vercel/cache/jsgrids");
const CACHE_TTL = 24 * 60 * 60 * 1000;

const ATTEMPTS = 3;
const REQUEST_TIMEOUT = 10_000;
const MAX_RETRY_AFTER = 30_000;
const DEADLINE = 5 * 60 * 1000;

// Milliseconds between requests to one host, to be polite.
const INTERVAL = 200;
const INTERVALS: Record<string, number> = { "api.npmjs.org": 2000 };

type CacheEntry<T> = { time: number; value: T | null };

const isFresh = (entry: CacheEntry<unknown> | null): boolean => {
  const age = entry ? Date.now() - entry.time : Infinity;
  return age >= 0 && age < CACHE_TTL;
};

/** Throttled, retried requests, and a disk cache. Use one per build. */
export class Http {
  requests = 0;
  cacheHits = 0;
  failures: { kind: string; id: string; problem: string }[] = [];

  private deadline = Date.now() + DEADLINE;
  private nextSlot = new Map<string, number>();

  constructor(private cacheDir = CACHE_DIR) {}

  /** Resolves to a 2xx response, and rejects for everything else. */
  async request(url: string, init: RequestInit = {}): Promise<Response> {
    const { host } = new URL(url);
    // Say who we are. Package Phobia only answers sites that it knows.
    const headers = new Headers(init.headers);
    headers.set("User-Agent", SITE_URL);
    for (let attempt = 1; ; attempt++) {
      await this.checkBlocked(host);
      await this.waitForSlot(host);
      await this.checkBlocked(host); // An earlier request may have found out.
      this.requests++;

      let problem: string;
      let status = 0;
      let retryAfter = 0;
      try {
        const res = await fetch(url, {
          ...init,
          headers,
          signal: AbortSignal.timeout(
            Math.max(1, Math.min(REQUEST_TIMEOUT, this.deadline - Date.now())),
          ),
        });
        // Read it all here, so that a broken connection is retried too.
        if (res.ok) return new Response(await res.arrayBuffer(), res);

        status = res.status;
        problem = `HTTP ${status}`;
        retryAfter = parseRetryAfter(res.headers.get("retry-after"));
        // A bot challenge looks like a 429, but no number of retries passes it,
        // so leave the host alone until this entry expires.
        if (res.headers.has("x-vercel-mitigated")) {
          await this.write("blocked", host, true);
          continue;
        }
        // GitHub also sends 403 with Retry-After when it limits requests.
        const retryable =
          res.status === 429 ||
          res.status >= 500 ||
          (res.status === 403 && retryAfter > 0);
        if (!retryable || retryAfter > MAX_RETRY_AFTER) {
          throw new HttpError(host, res.status);
        }
      } catch (err) {
        if (err instanceof HttpError) throw err;
        problem = err instanceof Error ? err.message : String(err);
      }

      if (attempt === ATTEMPTS) {
        throw status
          ? new HttpError(host, status)
          : new Error(`${host}: ${problem}`);
      }
      // Hold back every request to this host, not only this one.
      this.delayHost(host, Math.max(retryAfter, 1000 * attempt));
    }
  }

  /**
   * Looks up `ids`, and calls `load` for the ones without a fresh cache entry,
   * at most `batchSize` at a time. `load` returns null for something that does
   * not exist, which is cached too, and leaves out what it could not load. If
   * it fails, the old values are used, except when the API rejects our token:
   * that would go unnoticed while the numbers get older and older.
   */
  async cached<T>(
    kind: string,
    ids: string[],
    batchSize: number,
    load: (
      ids: string[],
      old: Map<string, T | null>,
    ) => Promise<Map<string, T | null>>,
  ): Promise<Map<string, T | null>> {
    const values = new Map<string, T | null>();
    const stale: string[] = [];
    for (const id of new Set(ids)) {
      const entry = await this.read<T>(kind, id);
      if (entry) values.set(id, entry.value);
      if (isFresh(entry)) this.cacheHits++;
      else stale.push(id);
    }

    const batches = [];
    for (let i = 0; i < stale.length; i += batchSize) {
      batches.push(stale.slice(i, i + batchSize));
    }
    await Promise.all(
      batches.map(async (batch) => {
        let loaded = new Map<string, T | null>();
        let problem = "no data";
        try {
          loaded = await load(batch, values);
        } catch (err) {
          if (err instanceof HttpError && err.status === 401) throw err;
          problem = err instanceof Error ? err.message : String(err);
        }
        for (const id of batch) {
          const value = loaded.get(id);
          if (value === undefined) {
            const note = values.has(id) ? ", using old data" : "";
            this.failures.push({ kind, id, problem: problem + note });
          } else {
            values.set(id, value);
            await this.write(kind, id, value);
          }
        }
      }),
    );
    return values;
  }

  private async checkBlocked(host: string) {
    if (isFresh(await this.read("blocked", host))) {
      throw new Error(`${host} blocks automated requests`);
    }
  }

  private delayHost(host: string, ms: number) {
    const next = Math.max(this.nextSlot.get(host) ?? 0, Date.now() + ms);
    this.nextSlot.set(host, next);
  }

  private async waitForSlot(host: string) {
    for (;;) {
      const now = Date.now();
      const slot = this.nextSlot.get(host) ?? now;
      if (Math.max(slot, now) >= this.deadline) {
        throw new Error(`${host}: out of time for this build`);
      }
      if (slot <= now) {
        this.nextSlot.set(host, now + (INTERVALS[host] ?? INTERVAL));
        return;
      }
      // Look again afterwards, because the slot may be taken or moved by then.
      await Bun.sleep(slot - now);
    }
  }

  private path(kind: string, id: string) {
    return join(this.cacheDir, kind, `${encodeURIComponent(id)}.json`);
  }

  private async read<T>(
    kind: string,
    id: string,
  ): Promise<CacheEntry<T> | null> {
    try {
      const entry = JSON.parse(await readFile(this.path(kind, id), "utf8"));
      return typeof entry.time === "number" && "value" in entry ? entry : null;
    } catch {
      return null; // Missing or corrupt
    }
  }

  private async write<T>(kind: string, id: string, value: T | null) {
    const path = this.path(kind, id);
    const temporary = `${path}.${process.pid}.tmp`;
    await mkdir(dirname(path), { recursive: true });
    await writeFile(temporary, JSON.stringify({ time: Date.now(), value }));
    await rename(temporary, path);
  }
}

export class HttpError extends Error {
  constructor(
    host: string,
    readonly status: number,
  ) {
    super(
      `${host}: HTTP ${status}${status === 401 ? ", so the token is wrong or has expired" : ""}`,
    );
  }
}

// Retry-After is a number of seconds or a date.
const parseRetryAfter = (value: string | null): number => {
  if (!value) return 0;
  const ms = Number(value) * 1000;
  return (
    Math.max(0, Number.isNaN(ms) ? Date.parse(value) - Date.now() : ms) || 0
  );
};
