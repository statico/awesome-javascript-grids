# Contributing

## Pull requests are disabled — please file an issue

This project does not accept pull requests. It is faster to tell a coding agent what to change than it is to review someone else's diff, so contributions come in as descriptions rather than patches.

[Open an issue](https://github.com/statico/awesome-javascript-grids/issues/new/choose) and pick **New library**, **Library edit**, or **Other**. Be as descriptive as you want; a thorough issue is worth more than a patch.

## Listing criteria

It is now cheap to generate a plausible-looking library in an afternoon, so new entries must show they are established before being listed. A library must meet **at least one** of:

1. **Age:** the GitHub repo or npm package was created at least 6 months ago and has had a commit or release in the last 6 months. Creation dates come from the GitHub and npm APIs, not from git commit dates.
2. **Stars:** at least 100 GitHub stars.
3. **Downloads:** at least 500 weekly npm downloads.

In addition, every entry must have an **identifiable maintainer**: a person or company with a public footprint that predates the library. Closed-source products without a GitHub repo meet this through the company behind them.

Entries that were listed before this rule are grandfathered. If your library does not qualify yet, wait until it does and open the issue then; it will be welcome.

## Adding or updating a library

These are the steps a maintainer follows when acting on an issue.

1. Skim `lib/features.ts` to learn the feature flags so you can describe the library's capabilities accurately.
2. Add or edit a YAML file in `data/` — see the existing files for the schema (title, home URL, GitHub repo, npm package, license, supported frameworks, resources for AI agents, and features). This powers the interactive site.
3. Add or update the library's entry in `README.md` by hand, keeping the list alphabetical. Separate the link and description with a dash, start the description with an uppercase letter, and end it with a period.
4. Commit, referencing the issue so it closes.

All library descriptions are adapted from each package's home page. Keep the YAML `description` to 300 characters or fewer; the build enforces this.

## Frameworks

`vanilla` shows as "No framework". Set it to `true` if the library works in a plain web page, and people do not have to add a framework or jQuery themselves. It is fine if the library comes with one inside, such as Preact.

## Resources for AI agents

List what the library offers to coding agents under `agents`. Leave out what it does not have. The values are URLs:

- `skill`: an agent skill, or the page or repository that has it
- `mcp`: the page that explains how to set up the MCP server
- `llmsTxt`: the `llms.txt` file

Open every link first. Many sites answer any address with a normal page, and some of these files are about another product of the vendor.

## Maintenance status

Every build works out whether each library is still maintained, from GitHub and npm. Do not write it in the YAML file. The rules are in `lib/status.ts`, and visitors can read them in the [glossary](https://jsgrids.statico.io/glossary).

- **Unmaintained:** at least one of these is true. The site hides these libraries by default and lists them last.
  - The GitHub repository is archived, and there was no npm release after that.
  - The last commit to the default branch and the last npm release are both at least three years old.
  - The project itself says that it is no longer maintained. Only a person can see this, so add `unmaintained: <URL of the statement>` to the YAML file.
- **Quiet:** the last commit or npm release is one to three years old.
- **Unknown:** there is no public repository or npm package to take dates from, or GitHub or npm did not answer.
- **Active:** everything else.

The build also warns about a deprecated npm package, a repository that has moved, and a library that is listed under "No framework" although its npm package needs one.

## Local development

See [Running locally](README.md#running-locally). `bun test` runs the tests, and `bun fmt` formats the code. To check the types, run `bun install` once, and then `bun check`.

Information on each library lives in `data/` and is parsed in `lib/libraries.ts`.

## How it's built

- [Bun](https://bun.com/) runs a TypeScript build script that writes static HTML and Markdown files. The only npm package is `@types/bun`, for checking the types.
- This site is hosted on [Vercel](https://vercel.com/).
- Icons are from [Lucide](https://lucide.dev/), except for the logos of the frameworks. They are in `lib/icons.ts`.
- The GitHub corner thing is Tim Holman's fancy [GitHub Corners](http://tholman.com/github-corners/).

## License

The curated list itself (the contents of `README.md` and `data/`) is dedicated to the public domain under [CC0 1.0](LICENSE). The source code that builds and serves this site is licensed under the [MIT License](LICENSE-CODE).
