import { FeatureTerms, MetricTerms } from "@/lib/glossary";
import { markdownResponse } from "@/lib/markdown";
import { Pages } from "@/lib/site";

export const dynamic = "force-static";

const toList = (terms: typeof FeatureTerms) =>
  terms.map((t) => `- **${t.title}**: ${t.description}`).join("\n");

export function GET() {
  return markdownResponse(
    Pages.glossary,
    `# Glossary

${Pages.glossary.description}

## Features

${toList(FeatureTerms)}

## Metrics

${toList(MetricTerms)}`,
  );
}
