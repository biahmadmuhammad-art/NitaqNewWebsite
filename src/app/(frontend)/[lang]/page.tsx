import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Hero } from "@/components/sections/Hero/Hero";
import heroStyles from "@/components/sections/Hero/hero.module.css";
import { Logos } from "@/components/sections/Logos/Logos";
import { Services } from "@/components/sections/Services/Services";
import { Why } from "@/components/sections/Why/Why";
import { Work } from "@/components/sections/Work/Work";
import { homeContent } from "@/content/home";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  // Home uses the full brand title, not the "%s — Nitaq" template.
  return { ...pageMetadata(lang, "", { title: dict.meta.title, description: dict.meta.description }), title: { absolute: dict.meta.title } };
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const content = homeContent[lang];

  // Temporary top bar until the header section is specified.
  const topBar = (
    <div className={heroStyles.topBar}>
      {/* English wordmark in both languages, by decision. */}
      <Image src="/brand/nitaq-wordmark-lime.svg" alt="Nitaq" width={110} height={41} loading="eager" />
      <LanguageSwitcher current={lang} label={dict.common.switchLanguage} />
    </div>
  );

  return (
    <main id="main">
      <Hero lang={lang} topBar={topBar} {...content.hero} />
      <Logos {...content.logos} />
      <Services lang={lang} {...content.services} />
      <Work lang={lang} services={content.services.items} {...content.work} />
      <Why lang={lang} {...content.why} />
    </main>
  );
}
