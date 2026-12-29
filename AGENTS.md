# AGENTS.md

This file provides guidance to coding agents when working with code in this repository. `CLAUDE.md` is a symlink to it. `public/AGENTS.md` is a different file, for agents that read the website.

## Project overview

jsgrids (https://jsgrids.statico.io/) is a searchable, curated list of JavaScript spreadsheet and data grid libraries. A Bun script reads the YAML files in `data/`, adds statistics from GitHub, npm, Package Phobia, bundlejs and OSV, and writes a static site to `dist/`.

The site needs no npm packages, and it should stay that way. Use Bun and web platform built-ins. The only one in `package.json` is `@types/bun`, for `bun check`.

## Commands

```bash
bun dev        # build, serve on http://localhost:3000, rebuild on change
bun run build  # write dist/
bun run serve  # show the pages in dist/ on http://localhost:4000
bun test
bun fmt        # format everything, there is no other formatter or linter
bun check      # check the types, needs `bun install` once
bun cards.ts   # draw the preview images for social media and GitHub
```

The build needs `GITHUB_TOKEN`, from `.env.local` or the environment.

## How it fits together

- `build.ts` loads the libraries, adds the statistics, renders every page and writes `dist/`. `dev.ts` is the local server.
- `lib/libraries.ts` reads and validates `data/*.yml`. Any problem fails the build.
- `lib/stats.ts` fetches the statistics. GitHub numbers come from one batched GraphQL query, except contributor counts, which only the REST API has. A failed request never removes a library; its numbers show as "n/a". A missing or rejected GitHub token does fail the build.
- `lib/status.ts` decides whether a library is still maintained. It is the only place with those rules, and never a field in the YAML files, except for `unmaintained`, which links to a statement by the project.
- `lib/http.ts` handles caching, retries, timeouts and rate limits. The cache is in `.vercel/cache/jsgrids`, which Vercel keeps between builds. Entries are fresh for 24 hours, bundle sizes for 30 days because they belong to one version, and old ones are used if an API is down. Use a new `kind` if the shape of a cached value changes.
- `lib/pages.ts` renders the HTML, and `lib/markdown.ts` renders the Markdown version of each page and `index.json`, for AI agents. `lib/prompt.ts` writes the text of the "Copy prompt" button.
- `lib/layout.ts` has the header and the footer of every page.
- `client.ts` filters and sorts the rendered cards and table rows in the browser. `styles.css` is the only stylesheet. Both are inlined into the pages.

## Rules

- Build HTML only with the `html` tag from `lib/html.ts`, which escapes every value. Library data comes from strangers, so never pass it to `raw()`.
- Import local files with their `.ts` extension.
- `data/*.yml` is edited by hand. Keep it readable, and keep validation errors specific.

## Adding a library

Add `data/library-name.yml`, copying the fields from an existing file, then follow the steps in `CONTRIBUTING.md`.

## Reviewing library submissions

New entries in `data/` must meet the listing criteria in `CONTRIBUTING.md`: at least 6 months old with recent activity, or 100+ GitHub stars, or 500+ weekly npm downloads, plus an identifiable maintainer. Verify against the GitHub and npm APIs, never against git commit dates, which are easy to rewrite. Entries already in `data/` are grandfathered.

## Adding a feature

Add it to `lib/features.ts` with a title, abbreviation and description. Set `important: true` to point out libraries that lack it. Then set it in the YAML files where it applies. `esModules` and `signed` are the exception: `lib/stats.ts` reads them from npm.

## Icons

Use [Lucide](https://lucide.dev/) for everything except the logos of GitHub and the frameworks, and its sparkles for anything about AI. Copy the shapes into `lib/icons.ts`.

## Deployment

The site is hosted on Vercel as static files. Git deploys are off; a weekly GitHub Action calls a deploy hook to refresh the statistics. `vercel.json` holds the build settings and serves the Markdown version of a page to requests with `Accept: text/markdown`.
