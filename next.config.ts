import type { NextConfig } from "next";
import { Pages } from "./lib/site";

const nextConfig: NextConfig = {
  staticPageGenerationTimeout: 300,
  // typescript@7 is the native port and no longer exposes the JS compiler
  // API that Next's built-in type checker uses, so shell out to tsc instead.
  experimental: { useTypeScriptCli: true },
  // Serve the Markdown version of a page to clients that ask for it.
  rewrites: async () => ({
    beforeFiles: Object.values(Pages).map(({ path, markdownPath }) => ({
      source: path,
      destination: markdownPath,
      has: [
        { type: "header", key: "accept", value: ".*text/markdown.*" },
      ],
    })),
    afterFiles: [],
    fallback: [],
  }),
};

export default nextConfig;
