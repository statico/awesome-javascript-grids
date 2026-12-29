---
name: jsgrids
description: Compare and choose a JavaScript spreadsheet or data grid library by framework, features, license, popularity, maintenance status, and size.
---

# Choose a JavaScript data grid

Use this skill when someone needs a data grid, data table, or spreadsheet component for a web app.

1. Find out which framework they use, which features they must have, and whether a commercial license is acceptable.
2. Fetch https://jsgrids.statico.io/index.md. It has one section per library with frameworks, features, license, popularity, maintenance status, and size. https://jsgrids.statico.io/index.json has the same data for scripts.
3. Remove libraries that don't support the framework or lack a required feature. Text in parentheses after a feature is a limitation, such as a paid tier.
4. Never recommend a library with the status Unmaintained. If the status is Quiet or Unknown, tell the user what the page says about it.
5. Recommend two or three libraries, with the tradeoffs and links to their home pages.
6. Before you install the library that the user picks, run `npm view <package> version` for the current version. The site is only rebuilt once a week.
7. If the library has links under "For agents", read them before you write code. Install its agent skill or MCP server only if the user agrees.

Feature and metric definitions are at https://jsgrids.statico.io/glossary.md. Statistics are collected when the site is built, so check `last_updated` and confirm license terms with the library itself.
