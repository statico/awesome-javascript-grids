import type { MetadataRoute } from "next";
import { Pages, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  // Statistics are refreshed on every build, so every page changes.
  const lastModified = new Date();
  return Object.values(Pages).map(({ path }) => ({
    url: SITE_URL + path,
    lastModified,
  }));
}
