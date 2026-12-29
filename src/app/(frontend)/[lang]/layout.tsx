import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Manrope, Readex_Pro } from "next/font/google";
import { hasLocale, locales, localeMeta } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { OffscreenPause } from "@/components/providers/OffscreenPause";
import { CustomCursor } from "@/components/layout/CustomCursor";
import { Intro, INTRO_SCRIPT } from "@/components/layout/Intro";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_URL } from "@/lib/seo";
import "../globals.css";

// Provisional pair until the design system is extracted from the finished sections.
const latin = Manrope({ variable: "--font-latin", subsets: ["latin"], display: "swap" });
const arabic = Readex_Pro({ variable: "--font-arabic", subsets: ["arabic"], display: "swap" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  // Site-wide defaults only; each page sets its own canonical/hreflang via pageMetadata().
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: dict.meta.title, template: `%s — Nitaq` },
    description: dict.meta.description,
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <html lang={lang} dir={localeMeta[lang].dir} className={`${latin.variable} ${arabic.variable}`} suppressHydrationWarning>
      <body>
        {/* Decides, before anything below it is painted, whether the intro plays (see Intro.tsx).
            In <body>, not a custom <head>: that made Next stream its own head tags into the body. */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
        <Intro />
        <a href="#main" className="skip-link">
          {dict.common.skipToContent}
        </a>
        <SmoothScroll>{children}</SmoothScroll>
        <OffscreenPause />
        <CustomCursor />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "Nitaq",
            url: SITE_URL,
            logo: `${SITE_URL}/brand/nitaq-icon-on-purple.svg`,
          }}
        />
      </body>
    </html>
  );
}
