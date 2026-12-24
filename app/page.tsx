import React from "react";
import { getLibraries } from "@/lib/libraries";
import { pageMetadata, Pages } from "@/lib/site";
import { SortOptions } from "@/lib/sorting";
import IndexPage from "../components/IndexPage";
import JsonLd from "../components/JsonLd";

export const maxDuration = 60;

export const metadata = pageMetadata(Pages.home);

export default async function Page() {
  const items = await getLibraries();
  const ts = new Date().toISOString();
  const itemList = {
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items
      .slice()
      .sort(SortOptions[0].fn)
      .map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: item.title,
        url: item.homeUrl ?? undefined,
      })),
  };

  return (
    <>
      <JsonLd page={Pages.home} ts={ts} mainEntity={itemList} />
      <IndexPage items={items} ts={ts} />
    </>
  );
}
