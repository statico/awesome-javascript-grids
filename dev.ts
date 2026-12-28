import { watch } from "node:fs";
import { join } from "node:path";
import { Pages } from "./lib/site.ts";

const ROOT = import.meta.dir;
const DIST = join(ROOT, "dist");
const RELOAD_PATH = "/__reload";
const RELOAD_SCRIPT = `<script>new EventSource("${RELOAD_PATH}").onmessage = () => location.reload()</script>`;

const browsers = new Set<ReadableStreamDefaultController<string>>();
let error = "";

// A new process, because this one would keep using the old modules.
const build = async () => {
  const child = Bun.spawn([process.execPath, "build.ts"], {
    cwd: ROOT,
    stdout: "inherit",
    stderr: "pipe",
  });
  const output = await new Response(child.stderr).text();
  process.stderr.write(output);
  error = (await child.exited) === 0 ? "" : output;
  for (const browser of browsers) browser.enqueue("data: reload\n\n");
};

let timer: Timer | undefined;
let queue = Promise.resolve();
const rebuild = () => {
  // Editors cause several events for each save.
  clearTimeout(timer);
  timer = setTimeout(() => (queue = queue.then(build)), 100);
};

const ROOT_FILES = ["build.ts", "client.ts", "styles.css"];
// Watch the folder, because many editors replace a file when they save it.
watch(ROOT, (_, file) => {
  if (file && ROOT_FILES.includes(file)) rebuild();
});
for (const dir of ["data", "lib", "public"]) {
  watch(join(ROOT, dir), { recursive: true }, rebuild);
}

const html = (body: string, status = 200) =>
  new Response(body + RELOAD_SCRIPT, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", Vary: "Accept" },
  });

const reloadStream = () => {
  let controller: ReadableStreamDefaultController<string>;
  const stream = new ReadableStream<string>({
    start(c) {
      browsers.add((controller = c));
      c.enqueue(": connected\n\n");
    },
    cancel: () => void browsers.delete(controller),
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream" },
  });
};

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(process.env.PORT) || 3000,
  idleTimeout: 0, // Keep the reload stream open.
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === RELOAD_PATH) return reloadStream();
    await queue; // A running build is replacing the files.

    // vercel.json does the same on the real site.
    const page = Object.values(Pages).find((page) => page.path === path);
    const markdown = req.headers.get("accept")?.includes("text/markdown");
    if (page && !markdown) {
      if (error) return html(`<pre>${Bun.escapeHTML(error)}</pre>`, 500);
      const name = path === "/" ? "/index" : path;
      return html(await Bun.file(join(DIST, `${name}.html`)).text());
    }

    const file = Bun.file(join(DIST, page ? page.markdownPath : path));
    if (!(await file.exists()))
      return new Response("Not found", { status: 404 });
    return new Response(file, { headers: page ? { Vary: "Accept" } : {} });
  },
});

await (queue = build());
console.log(`Ready on ${server.url}`);
