import { getLibraries } from "@/lib/libraries";
import { libraryToMarkdown, markdownResponse } from "@/lib/markdown";
import { Pages } from "@/lib/site";
import { SortOptions } from "@/lib/sorting";

export const dynamic = "force-static";

export async function GET() {
  const items = (await getLibraries()).slice().sort(SortOptions[0].fn);
  return markdownResponse(
    Pages.home,
    `# Awesome JavaScript Grids

A curated list of ${items.length} JavaScript spreadsheet and data grid libraries, sorted by popularity (GitHub stars plus weekly NPM downloads). "Not" lists the important features that a library lacks. For links only, see the [compact list](/list.md).

## Libraries

${items.map(libraryToMarkdown).join("\n\n")}`,
  );
}
