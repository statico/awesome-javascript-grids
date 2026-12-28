import { rm } from "node:fs/promises";
import { join } from "node:path";
import { Http, HttpError } from "./lib/http.ts";
import { readLibraries } from "./lib/libraries.ts";
import { renderMachineFiles } from "./lib/markdown.ts";
import { renderPages } from "./lib/pages.ts";
import { addStats } from "./lib/stats.ts";

const DIST = join(import.meta.dir, "dist");
const PUBLIC = join(import.meta.dir, "public");

// Not a file copy, because on macOS that changes the originals enough to make
// dev.ts build again, forever.
const readPublic = async () => {
  const files: Record<string, Uint8Array> = {};
  for await (const path of new Bun.Glob("**/*").scan({
    cwd: PUBLIC,
    dot: true,
  })) {
    if (path.endsWith(".DS_Store")) continue;
    files[path] = await Bun.file(join(PUBLIC, path)).bytes();
  }
  return files;
};

const build = async () => {
  const start = performance.now();
  const http = new Http();
  const libraries = await addStats(http, await readLibraries());
  const now = new Date();
  const files: Record<string, string | Uint8Array> = {
    ...(await readPublic()),
    ...(await renderPages(libraries, now)),
    ...(await renderMachineFiles(libraries, now)),
  };

  // Everything that can fail is done, so replace the previous build.
  await rm(DIST, { recursive: true, force: true });
  for (const [path, content] of Object.entries(files)) {
    await Bun.write(join(DIST, path), content);
  }

  const failures = Map.groupBy(
    http.failures,
    ({ kind, problem }) => `${kind}: ${problem}`,
  );
  for (const [problem, group] of failures) {
    const ids = group.map(({ id }) => id);
    const more = ids.length > 3 ? ` and ${ids.length - 3} more` : "";
    console.warn(`${problem} (${ids.slice(0, 3).join(", ")}${more})`);
  }
  const seconds = ((performance.now() - start) / 1000).toFixed(1);
  console.log(
    `Built ${libraries.length} libraries in ${seconds} s: ${http.requests} requests, ${http.cacheHits} cache hits, ${http.failures.length} failures`,
  );
};

try {
  await build();
} catch (err) {
  // Our own errors explain themselves. Others are bugs, and need a stack trace.
  const expected =
    err instanceof HttpError ||
    (err instanceof Error && err.constructor === Error);
  console.error("Build failed:");
  console.error(expected ? err.message : err);
  process.exit(1);
}
