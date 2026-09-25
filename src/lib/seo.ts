import type { Metadata } from "next";
import { defaultLocale, locales, type Locale } from "@/i18n/config";

// Set NEXT_PUBLIC_SITE_URL in Vercel once the domain is final; canonicals and the sitemap read it.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100").replace(/\/$/, "");

// Every public page, as a path without the locale prefix. Add a line when a page ships —
// the sitemap and the SEO tests both read this list.
export const PUBLIC_PATHS = [""] as const;

const localized = (locale: Locale, path: string) => `/${locale}${path}`;

// canonical + hreflang for one page: each language points at itself, x-default at English.
export function alternatesFor(locale: Locale, path: string): Metadata["alternates"] {
  return {
    canonical: localized(locale, path),
    languages: {
      ...Object.fromEntries(locales.map((l) => [l, localized(l, path)])),
      "x-default": localized(defaultLocale, path),
    },
  };
}

// Use in every page's generateMetadata so no page ships without its canonical and hreflang.
export function pageMetadata(
  locale: Locale,
  path: string,
  { title, description }: { title: string; description: string },
): Metadata {
  return {
    title,
    description,
    alternates: alternatesFor(locale, path),
    openGraph: {
      title,
      description,
      url: localized(locale, path),
      siteName: "Nitaq",
      locale: locale === "ar" ? "ar_EG" : "en_US",
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
