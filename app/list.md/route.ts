import { getLibraries } from "@/lib/libraries";
import { link, markdownResponse, tableRow } from "@/lib/markdown";
import { Pages } from "@/lib/site";

export const dynamic = "force-static";

export async function GET() {
  const items = await getLibraries();
  const header = [
    "Name",
    "ID",
    "Source",
    "Home",
    "Demo",
    "NPM",
    "Package Phobia",
  ];
  const rows = items.map((item) =>
    tableRow([
      item.title,
      item.id,
      link("Source", item.github?.url),
      link("Home", item.homeUrl),
      link("Demo", item.demoUrl),
      link("NPM", item.npm?.url),
      link("Package Phobia", item.packagephobia?.url),
    ]),
  );
  return markdownResponse(
    Pages.list,
    `# All Libraries

For features, licenses, and popularity, see the [full comparison](/index.md).

${[tableRow(header), tableRow(header.map(() => "---")), ...rows].join("\n")}`,
  );
}
