type Feature = {
  title: string;
  abbreviation: string;
  description: string;
  /** Point out libraries that lack this feature. */
  important?: true;
};

const features = {
  accessible: {
    title: "Accessible",
    abbreviation: "A11y",
    description:
      "Uses semantic markup or ARIA attributes to make the interface less challenging to use.",
  },
  copyPaste: {
    title: "Copy and Paste",
    abbreviation: "C&P",
    description: "Supports copy and paste, preferably to the system clipboard.",
  },
  csvExport: {
    title: "CSV Export",
    abbreviation: "CSV",
    description:
      "The library has built-in functionality which lets you download a CSV file.",
  },
  customEditors: {
    title: "Custom Editors",
    abbreviation: "Edit",
    description:
      "The library lets you create your own dynamic cell value editor widgets.",
  },
  customFormatters: {
    title: "Custom Formatters",
    abbreviation: "Fmt",
    description:
      "The library lets you customize how data is shown in each grid cell.",
  },
  draggableRows: {
    title: "Draggable Rows",
    abbreviation: "Drag",
    description: "Allows rows to be reordered by dragging.",
  },
  editable: {
    title: "Editable Cells",
    abbreviation: "Edit",
    description: "Cell values can be changed to update data in memory.",
  },
  fillDown: {
    title: "Fill Down",
    abbreviation: "FD",
    description:
      "A drag handle or keyboard shortcut can be used to copy a value or formula to cells below the selected cell.",
  },
  fillRight: {
    title: "Fill Right",
    abbreviation: "FR",
    description:
      "A drag handle or keyboard shortcut can be used to copy a value or formula to cells to the right of the selected cell.",
  },
  esModules: {
    title: "ES Modules",
    abbreviation: "ESM",
    description:
      "The NPM package has ES modules, which help build tools leave out unused code. This comes from the package itself.",
  },
  filtering: {
    title: "Filtering",
    abbreviation: "Filt",
    description:
      "The library or interface has provisions for only showing rows that meet certain criteria. (Different from searching.)",
  },
  formulas: {
    title: "Formula Support",
    abbreviation: "Form",
    description:
      "The library has built-in support for deriving cell values from other cells.",
  },
  freezableCols: {
    title: "Freezable Columns",
    abbreviation: "FC",
    description:
      "The library lets you make columns persist on one or both sides of the grid.",
  },
  headless: {
    title: "Headless",
    abbreviation: "HL",
    description:
      "There is no user interface provided by default; this library is logic-only.",
  },
  i18n: {
    title: "i18n",
    abbreviation: "i18n",
    description: "Has features for internationalization and localization.",
  },
  mergeCells: {
    title: "Merge Cells",
    abbreviation: "Merge",
    description: "Supports merging cells.",
  },
  openSource: {
    title: "Open-source",
    abbreviation: "OSS",
    description:
      "The source code is public. The license can still limit how you may use it.",
    important: true,
  },
  pagination: {
    title: "Pagination",
    abbreviation: "Page",
    description:
      "Supports a widget to navigate through pages of rows as opposed to scrolling.",
  },
  pdfExport: {
    title: "PDF Export",
    abbreviation: "PDF",
    description:
      "The library has built-in functionality which lets you download a PDF.",
  },
  pivots: {
    title: "Pivot Tables",
    abbreviation: "Pvt",
    description: "Has support for pivot tables.",
  },
  rangeSelection: {
    title: "Range Selection",
    abbreviation: "Rng",
    description: "An arbitrary block of cells can be selected.",
  },
  resizableCols: {
    title: "Resizable Columns",
    abbreviation: "Rsz",
    description: "The user interface lets you resize columns by dragging.",
  },
  responsive: {
    title: "Responsive",
    abbreviation: "Resp",
    description: "Works well on tablet and mobile devices.",
  },
  rowGrouping: {
    title: "Row Grouping",
    abbreviation: "Grp",
    description:
      "Whether rows be grouped and preferably collapsed and expanded.",
  },
  rowPinning: {
    title: "Row Pinning",
    abbreviation: "Pin",
    description: "Whether rows be pinned to top or bottom.",
  },
  rowSelection: {
    title: "Row Selection",
    abbreviation: "Sel",
    description: "Entire rows can be selected.",
  },
  search: {
    title: "Search",
    abbreviation: "Srch",
    description:
      "Lets users search cells and jump to their location, and maybe replace values, too. (Different from filtering.)",
  },
  serverSide: {
    title: "Server-Side",
    abbreviation: "SS",
    description:
      "Has the ability to use external data sources to fetch, filter, and sort data.",
  },
  signed: {
    title: "Signed Releases",
    abbreviation: "Sign",
    description:
      "The latest release on NPM has a signed statement (provenance) of the source code and the build that it came from. This comes from NPM.",
  },
  sorting: {
    title: "Sorting",
    abbreviation: "Sort",
    description:
      "The library or interface has provisions for ordering rows given certain criteria.",
  },
  sparklines: {
    title: "Sparklines",
    abbreviation: "Spark",
    description: "Has support for sparklines (miniaturized charts) in cells.",
  },
  theming: {
    title: "Theming",
    abbreviation: "Theme",
    description:
      "Has built-in support for custom theming and style customization.",
  },
  trees: {
    title: "Tree Data",
    abbreviation: "Tree",
    description: "Has support for hierarchical data.",
  },
  typescript: {
    title: "TypeScript",
    abbreviation: "TS",
    description:
      "The library provides TypeScript type definitions or is written in TypeScript.",
    important: true,
  },
  xlsxExport: {
    title: "XLSX Export",
    abbreviation: "XLSX",
    description:
      "The library has built-in functionality which lets you download an Excel workbook.",
  },
  virtualization: {
    title: "Virtualization",
    abbreviation: "Virt",
    description:
      "Uses a technique to greatly reduce DOM elements and increase performance.",
  },
} satisfies Record<string, Feature>;

export type FeatureName = keyof typeof features;

export const Features: Record<FeatureName, Feature> = features;

export const FeatureNames = (Object.keys(Features) as FeatureName[]).sort();
