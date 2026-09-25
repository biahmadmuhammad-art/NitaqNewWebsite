import type { Locale } from "@/i18n/config";

// Home page content per language. Shapes mirror future Payload blocks: a section receives exactly these props.

export type CharacterId = "writer" | "developer" | "designer";

export type HeroCharacter = {
  id: CharacterId;
  role: string;
  wizardRole: string;
  alt: string;
  wizardAlt: string;
  /** Starts transformed and turns human on interaction — hints that the others hide a wizard too. */
  startsAsWizard?: boolean;
};

export type HeroContent = {
  /** Small line above the titles: `lead` stays, `struck` gets crossed out. Visual only. */
  lead: string;
  struck: string;
  /** Rotating job titles under the struck line. */
  roles: string[];
  /** The whole h1 as one sentence for screen readers and crawlers. */
  headline: string;
  /** Physical order left → right, identical in both languages. */
  characters: HeroCharacter[];
  marqueeA: string[];
  marqueeB: string[];
  hoverHint: string;
  pauseLabel: string;
  playLabel: string;
  charactersLabel: string;
};

/** A client logo. `src` = the real logo file (in /public/logos); without it a placeholder mark
 *  is drawn from the name. */
export type ClientLogo = { name: string; src?: string };

export type LogosContent = {
  title: string;
  logos: ClientLogo[];
};

export type ServiceId = "performance" | "social" | "content" | "design" | "development" | "seo";

export type ServiceItem = {
  id: ServiceId;
  name: string;
  description: string;
  /** The tarot card's name for this service. */
  card: string;
  numeral: string;
};

export type ServicesContent = {
  eyebrow: string;
  title: string;
  intro: string;
  items: ServiceItem[];
};

export type HomeContent = { hero: HeroContent; logos: LogosContent; services: ServicesContent };

// Placeholder brands (invented names) until the real client logos arrive.
const PLACEHOLDER_LOGOS: ClientLogo[] = [
  { name: "Nilewave" }, { name: "Qasr" }, { name: "Orbita" }, { name: "Sandline" }, { name: "Falak" },
  { name: "Lumen & Co" }, { name: "Mazaya" }, { name: "Kite" }, { name: "Delta Nine" }, { name: "Rawa" },
];

export const homeContent: Record<Locale, HomeContent> = {
  en: {
    hero: {
      lead: "We are",
      struck: "wizards",
      roles: ["Marketers", "Developers", "Designers", "Storytellers", "Strategists", "Creators"],
      headline: "We're not wizards. We're marketers, developers, designers, storytellers, strategists and creators.",
      characters: [
        { id: "writer", role: "Content Writer", wizardRole: "Word Wizard", alt: "Nitaq's content writer holding a notebook and pen", wizardAlt: "Nitaq's content writer as a wizard holding a glowing spellbook" },
        { id: "developer", role: "Developer", wizardRole: "Code Wizard", alt: "Nitaq's developer holding a laptop", wizardAlt: "Nitaq's developer as a wizard holding a staff with a glowing code crystal", startsAsWizard: true },
        { id: "designer", role: "Designer", wizardRole: "Pixel Wizard", alt: "Nitaq's designer holding a drawing tablet and stylus", wizardAlt: "Nitaq's designer as a wizard holding a pen-tool staff and a glowing orb" },
      ],
      marqueeA: ["Strategy", "Content", "Code", "Design", "Growth"],
      marqueeB: ["Magic is just unseen work", "Ideas with a plan", "Growth by design", "Nitaq"],
      hoverHint: "Hover a wizard",
      pauseLabel: "Pause animations",
      playLabel: "Play animations",
      charactersLabel: "The Nitaq team",
    },
    logos: {
      title: "Trusted by brands that move",
      logos: PLACEHOLDER_LOGOS,
    },
    services: {
      eyebrow: "Services",
      title: "Six crafts, one spellbook",
      intro: "Every brand gets the craft it needs — planned together, measured honestly, delivered by people who do it every day.",
      items: [
        { id: "performance", numeral: "I", card: "The Seer", name: "Performance marketing", description: "Paid campaigns on Google, Meta, TikTok and Snapchat, built around your numbers and reported without the fog." },
        { id: "social", numeral: "II", card: "The Herald", name: "Social media", description: "Strategy, calendars, community and creative that keep your brand in the conversation, in Arabic and English." },
        { id: "content", numeral: "III", card: "The Scribe", name: "Content & copywriting", description: "Words that sell and rank: website copy, articles, scripts and campaigns written for the people you want to reach." },
        { id: "design", numeral: "IV", card: "The Artificer", name: "Branding & design", description: "Identities, visual systems and campaign design that make a brand recognisable before anyone reads a word." },
        { id: "development", numeral: "V", card: "The Enchanter", name: "Websites & apps", description: "Fast, bilingual websites, stores and web apps — designed, built and cared for after launch." },
        { id: "seo", numeral: "VI", card: "The Pathfinder", name: "SEO", description: "Technical fixes, content and search strategy that bring customers who are already looking for you." },
      ],
    },
  },
  ar: {
    hero: {
      lead: "نحن",
      struck: "سحرة",
      roles: ["مسوّقون", "مطوّرون", "مصمّمون", "صنّاع محتوى", "استراتيجيون", "مبدعون"],
      headline: "لسنا سحرة، بل مسوّقون ومطوّرون ومصمّمون وصنّاع محتوى واستراتيجيون ومبدعون.",
      characters: [
        { id: "writer", role: "كاتبة محتوى", wizardRole: "ساحرة الكلمات", alt: "كاتبة المحتوى في نطاق تحمل دفترًا وقلمًا", wizardAlt: "كاتبة المحتوى في نطاق بهيئة ساحرة تحمل كتاب تعاويذ مضيئًا" },
        { id: "developer", role: "مطوّر", wizardRole: "ساحر الأكواد", alt: "المطوّر في نطاق يحمل حاسوبًا محمولًا", wizardAlt: "المطوّر في نطاق بهيئة ساحر يحمل عصا ببلّورة كود مضيئة", startsAsWizard: true },
        { id: "designer", role: "مصمّم", wizardRole: "ساحر البكسل", alt: "المصمّم في نطاق يحمل لوح رسم وقلمًا رقميًا", wizardAlt: "المصمّم في نطاق بهيئة ساحر يحمل عصا بسنّ قلم وكرة مضيئة" },
      ],
      marqueeA: ["استراتيجية", "محتوى", "برمجة", "تصميم", "نمو"],
      marqueeB: ["السحر عملٌ لا يُرى", "أفكار لها خطة", "نموّ بالتصميم", "نطاق"],
      hoverHint: "مرّر على الساحر",
      pauseLabel: "إيقاف الحركة",
      playLabel: "تشغيل الحركة",
      charactersLabel: "فريق نطاق",
    },
    logos: {
      title: "علامات تجارية تثق بنا",
      logos: PLACEHOLDER_LOGOS,
    },
    services: {
      eyebrow: "خدماتنا",
      title: "ست مهارات، وكتاب تعاويذ واحد",
      intro: "كل علامة تجارية تحصل على المهارة التي تحتاجها، نخطط لها معًا، ونقيسها بصدق، وينفذها أشخاص يعملون بها كل يوم.",
      items: [
        { id: "performance", numeral: "I", card: "العرّاف", name: "التسويق بالأداء", description: "حملات إعلانية على جوجل وميتا وتيك توك وسناب شات، مبنية على أرقامك، وبتقارير واضحة بلا ضباب." },
        { id: "social", numeral: "II", card: "المُنادي", name: "إدارة السوشيال ميديا", description: "استراتيجية وجدول نشر وإدارة مجتمع وتصاميم تبقي علامتك حاضرة في الحديث، بالعربية والإنجليزية." },
        { id: "content", numeral: "III", card: "الكاتب", name: "كتابة المحتوى", description: "كلمات تبيع وتتصدر نتائج البحث: نصوص المواقع والمقالات والسكريبتات والحملات، مكتوبة لجمهورك تحديدًا." },
        { id: "design", numeral: "IV", card: "الصانع", name: "الهوية والتصميم", description: "هويات بصرية وأنظمة تصميم وتصاميم حملات تجعل علامتك معروفة قبل أن يقرأ أحد كلمة." },
        { id: "development", numeral: "V", card: "الساحر", name: "المواقع والتطبيقات", description: "مواقع ومتاجر وتطبيقات ويب سريعة وثنائية اللغة، نصممها ونبنيها ونرعاها بعد الإطلاق." },
        { id: "seo", numeral: "VI", card: "الدليل", name: "تحسين محركات البحث", description: "إصلاحات تقنية ومحتوى واستراتيجية بحث تجلب عملاء يبحثون عنك بالفعل." },
      ],
    },
  },
};
