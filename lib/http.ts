import { join } from "node:path";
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
const INTERVALS: Record<string, number> = {
  "api.npmjs.org": 2000,
  "deno.bundlejs.com": 500,
};

type CacheEntry<T> = { time: number; value: T | null };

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
      await this.waitForSlot(host);
      this.requests++;

      let error: Error;
      let retry = true;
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

        error = new HttpError(host, res.status);
        retryAfter = Number(res.headers.get("retry-after")) * 1000 || 0;
        // GitHub also sends 403 with Retry-After when it limits requests. A bot
        // challenge from Vercel looks like a 429, but retries never pass it.
        retry =
          (res.status === 429 ||
            res.status >= 500 ||
            (res.status === 403 && retryAfter > 0)) &&
          retryAfter <= MAX_RETRY_AFTER &&
          !res.headers.has("x-vercel-mitigated");
      } catch (err) {
        error = new Error(
          `${host}: ${err instanceof Error ? err.message : err}`,
        );
      }

      if (!retry || attempt === ATTEMPTS) throw error;
      // Hold back every request to this host, not only this one.
      const next = Date.now() + Math.max(retryAfter, 1000 * attempt);
      this.nextSlot.set(host, Math.max(this.nextSlot.get(host) ?? 0, next));
    }
  }

  /**
   * Looks up `ids`, and calls `load` for the ones without a fresh cache entry,
   * at most `batchSize` at a time. `load` returns null for something that does
   * not exist, which is cached too, and leaves out what it could not load. If
   * it fails, the old values are used, except when the API rejects our token:
   * that would go unnoticed while the numbers get older and older.
   *
   * A longer `ttl` is for ids that contain a version, because their values never
   * change. It does not apply to null, which may be a temporary problem.
   */
  async cached<T>(
    kind: string,
    ids: string[],
    batchSize: number,
    load: (
      ids: string[],
      old: Map<string, T | null>,
    ) => Promise<Map<string, T | null>>,
    ttl = CACHE_TTL,
  ): Promise<Map<string, T | null>> {
    const values = new Map<string, T | null>();
    const stale: string[] = [];
    for (const id of new Set(ids)) {
      const entry = await this.read<T>(kind, id);
      if (entry) values.set(id, entry.value);
      const maxAge = entry?.value === null ? CACHE_TTL : ttl;
      if (entry && Date.now() - entry.time < maxAge) this.cacheHits++;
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
      return await Bun.file(this.path(kind, id)).json();
    } catch {
      return null; // Missing or corrupt
    }
  }

  private async write<T>(kind: string, id: string, value: T | null) {
    const entry: CacheEntry<T> = { time: Date.now(), value };
    await Bun.write(this.path(kind, id), JSON.stringify(entry));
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
