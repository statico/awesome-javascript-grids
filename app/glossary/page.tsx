import JsonLd from "@/components/JsonLd";
import PageNav from "@/components/PageNav";
import { FeatureTerms, MetricTerms } from "@/lib/glossary";
import { pageMetadata, Pages } from "@/lib/site";

export const metadata = pageMetadata(Pages.glossary);

const Terms = ({ terms }: { terms: typeof FeatureTerms }) => (
  <dl className="mb-8 space-y-3">
    {terms.map(({ title, description }) => (
      <div key={title}>
        <dt className="font-semibold">{title}</dt>
        <dd>{description}</dd>
      </div>
    ))}
  </dl>
);

export default function GlossaryPage() {
  return (
    <div className="max-w-3xl mx-auto p-6">
      <JsonLd page={Pages.glossary} ts={new Date().toISOString()} />
      <PageNav />
      <h1 className="text-3xl font-bold mb-2">Glossary</h1>
      <p className="mb-6">{Pages.glossary.description}</p>
      <h2 className="text-xl font-bold mb-4">Features</h2>
      <Terms terms={FeatureTerms} />
      <h2 className="text-xl font-bold mb-4">Metrics</h2>
      <Terms terms={MetricTerms} />
    </div>
  );
}
