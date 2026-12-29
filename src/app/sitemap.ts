import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { PUBLIC_PATHS, SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

// One entry per page per language, each carrying its hreflang siblings.
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.flatMap((path) =>
    locales.map((locale) => ({
      url: `${SITE_URL}/${locale}${path}`,
      lastModified: new Date(),
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [l, `${SITE_URL}/${l}${path}`])),
      },
    })),
  );
}
