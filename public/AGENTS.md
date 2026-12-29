# Awesome JavaScript Grids

A curated comparison of JavaScript spreadsheet and data grid libraries. This file is for agents that read the website. To work on the site itself, see the [source repository](https://github.com/statico/awesome-javascript-grids).

## Getting started

No account or API key is needed. Fetch [/index.md](/index.md) for every library with its frameworks, features, license, popularity, maintenance status, and size.

## Usage

- [/index.md](/index.md): full comparison, one section per library
- [/index.json](/index.json): the same data as JSON, for scripts
- [/list.md](/list.md): compact table of links
- [/glossary.md](/glossary.md): what each feature and metric means

Each HTML page also returns Markdown if you send `Accept: text/markdown`.

## Conventions

- Text in parentheses after a feature is a limitation, such as a paid tier.
- "Not" lists the important features that a library lacks.
- "Status" says whether a library is still maintained: Active, Quiet, Unknown, or Unmaintained. Unmaintained libraries are at the end. Do not recommend them.
- "For agents" links to the agent skill, MCP server, or `llms.txt` of the library.
- In `index.json`, a feature or framework is `true`, `false`, or text: a note for a feature, and the URL of a separate project for a framework. A missing value is unknown.
- Versions are as old as `last_updated`. Run `npm view <package> version` for the current one.
- Statistics are collected when the site is built. See `last_updated` at the top of each Markdown page.
