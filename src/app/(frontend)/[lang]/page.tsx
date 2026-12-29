import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { BottomNav } from "@/components/layout/BottomNav";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { Contact, SiteFooter } from "@/components/sections/Contact/Contact";
import { Faq } from "@/components/sections/Faq/Faq";
import { Hero } from "@/components/sections/Hero/Hero";
import { Insights } from "@/components/sections/Insights/Insights";
import heroStyles from "@/components/sections/Hero/hero.module.css";
import { Logos } from "@/components/sections/Logos/Logos";
import { Mind } from "@/components/sections/Mind/Mind";
import { Process } from "@/components/sections/Process/Process";
import { Services } from "@/components/sections/Services/Services";
import { Team } from "@/components/sections/Team/Team";
import { Testimonials } from "@/components/sections/Testimonials/Testimonials";
import { Why } from "@/components/sections/Why/Why";
import { Work } from "@/components/sections/Work/Work";
import { homeContent } from "@/content/home";
import { asset } from "@/lib/assets";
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
      <Image src={asset("/brand/nitaq-wordmark-lime.svg")} alt="Nitaq" width={110} height={41} loading="eager" />
      <LanguageSwitcher current={lang} label={dict.common.switchLanguage} />
    </div>
  );

  return (
    <>
      <main id="main">
        <Hero lang={lang} topBar={topBar} {...content.hero} />
        <Logos {...content.logos} />
        <Services lang={lang} {...content.services} />
        <Work lang={lang} services={content.services.items} {...content.work} />
        <Why lang={lang} {...content.why} />
        <Process lang={lang} {...content.process} />
      <Mind lang={lang} content={content.mind} services={content.services.items} />
        <Testimonials lang={lang} {...content.testimonials} />
        <Team lang={lang} {...content.team} />
        <Insights lang={lang} {...content.insights} />
        <Faq {...content.faq} />
        <Contact content={content.contact} />
      </main>
      <SiteFooter lang={lang} content={content.contact} services={content.services.items} switcher={<LanguageSwitcher current={lang} label={dict.common.switchLanguage} />} />
      <BottomNav content={content.menu} switcher={<LanguageSwitcher current={lang} label={dict.common.switchLanguage} />} />
    </>
  );
}
