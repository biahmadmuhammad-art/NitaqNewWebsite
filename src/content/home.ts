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

export type ServiceId = "performance" | "social" | "content" | "design" | "development" | "seo" | "video";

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

export type WorkId = "nilewave" | "qasr" | "orbita" | "sandline";

/** A case study. Images live in /public/work as <id>-before.webp / <id>-after.webp. */
export type WorkItem = {
  id: WorkId;
  client: string;
  /** Which part of the screenshot stays in view when a card crops it (0 = left, 1 = right). */
  focus: number;
  title: string;
  year: string;
  services: ServiceId[];
  /** The headline result, e.g. "+184%", and what it measures. */
  metric: string;
  metricLabel: string;
  alt: string;
  beforeAlt: string;
};

export type WorkContent = {
  eyebrow: string;
  title: string;
  intro: string;
  /** How to see a project's old site: hover (mouse) or tap (touch). Projects transform on their own. */
  hoverHint: string;
  autoHint: string;
  before: string;
  after: string;
  /** "Show {client} before the redesign" — the frame is a toggle button for keyboards. */
  toggleLabel: string;
  items: WorkItem[];
};

export type WhyPoint = { title: string; text: string };

/** A number that counts up: shown as prefix + value + suffix. */
export type WhyStat = { value: number; prefix?: string; suffix?: string; label: string };

export type WhyContent = {
  eyebrow: string;
  title: string;
  intro: string;
  /** Exactly four: one per spread of the spellbook, one per corner around it. */
  points: WhyPoint[];
  stats: WhyStat[];
  cta: { title: string; text: string; button: string; href: string };
};

export type HomeContent = { hero: HeroContent; logos: LogosContent; services: ServicesContent; work: WorkContent; why: WhyContent };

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
      title: "Seven crafts, one spellbook",
      intro: "Every brand gets the craft it needs — planned together, measured honestly, delivered by people who do it every day.",
      items: [
        { id: "development", numeral: "I", card: "The Enchanter", name: "Websites & apps", description: "Fast, bilingual websites, stores and web apps — designed, built and cared for after launch." },
        { id: "seo", numeral: "II", card: "The Pathfinder", name: "SEO", description: "Technical fixes, content and search strategy that bring customers who are already looking for you." },
        { id: "video", numeral: "III", card: "The Illusionist", name: "Video editing", description: "Reels, ads and brand films cut to stop the scroll — edited, colour-graded, sound-designed and captioned in both languages." },
        { id: "design", numeral: "IV", card: "The Artificer", name: "Branding & design", description: "Identities, visual systems and campaign design that make a brand recognisable before anyone reads a word." },
        { id: "performance", numeral: "V", card: "The Seer", name: "Performance marketing", description: "Paid campaigns on Google, Meta, TikTok and Snapchat, built around your numbers and reported without the fog." },
        { id: "social", numeral: "VI", card: "The Herald", name: "Social media", description: "Strategy, calendars, community and creative that keep your brand in the conversation, in Arabic and English." },
        { id: "content", numeral: "VII", card: "The Scribe", name: "Content & copywriting", description: "Words that sell and rank: website copy, articles, scripts and campaigns written for the people you want to reach." },
      ],
    },
    work: {
      eyebrow: "Selected work",
      title: "Before the spell, and after",
      intro: "What our clients had when they came to us, and what they left with.",
      hoverHint: "Hover a project to see it before the spell",
      autoHint: "Tap a project to see it before the spell",
      before: "Before",
      after: "After",
      toggleLabel: "Show {client} before and after the redesign",
      // PLACEHOLDER case studies: invented brands, screenshots and numbers. Replace with real work.
      items: [
        { id: "nilewave", client: "Nilewave", focus: 1, title: "A skincare brand that finally sells online", year: "2025", services: ["design", "development", "seo"], metric: "+184%", metricLabel: "online sales in six months", alt: "Nilewave's new website: a calm sand-and-teal skincare store", beforeAlt: "Nilewave's old website: a grey page with a placeholder banner" },
        { id: "qasr", client: "Qasr", focus: 1, title: "A launch that filled the sales calendar", year: "2025", services: ["design", "development", "video"], metric: "3.2×", metricLabel: "qualified leads per month", alt: "Qasr's new website: a dark green and gold residential launch page", beforeAlt: "Qasr's old website: a grey page with a placeholder banner" },
        { id: "orbita", client: "Orbita", focus: 0.95, title: "An app launch people actually downloaded", year: "2024", services: ["performance", "video", "social"], metric: "−38%", metricLabel: "cost per install", alt: "Orbita's new website: a navy fintech landing page with the app on a phone", beforeAlt: "Orbita's old website: a grey page with a placeholder banner" },
        { id: "sandline", client: "Sandline", focus: 0.7, title: "Three restaurants, one voice", year: "2024", services: ["social", "content", "design"], metric: "1.4M", metricLabel: "people reached in 90 days", alt: "Sandline's new website: a terracotta restaurant page with plates of food", beforeAlt: "Sandline's old website: a grey page with a placeholder banner" },
      ],
    },
    why: {
      eyebrow: "Why Nitaq",
      title: "The ingredients of the spell",
      intro: "No smoke, no mirrors: four things we do on every project.",
      points: [
        { title: "Arabic and English, both native", text: "Every word is written in the language it's read in. Nothing is translated as an afterthought." },
        { title: "One team, every craft", text: "Strategy, design, code, video, content and ads under one roof, so nothing gets lost between agencies." },
        { title: "Numbers you can read", text: "Monthly reports in plain language: what we spent, what it brought and what we'll do next." },
        { title: "Built to last", text: "Fast, accessible, search-ready work that you own outright, with support long after launch." },
      ],
      // PLACEHOLDER numbers: replace with Nitaq's real ones before launch.
      stats: [
        { value: 120, suffix: "+", label: "projects delivered" },
        { value: 8, label: "years of practice" },
        { value: 40, suffix: "+", label: "brands that trust us" },
        { value: 24, suffix: "h", label: "to our first reply" },
      ],
      // href: the contact section, once it exists.
      cta: { title: "Your brand, after the spell", text: "Tell us where you are today, and we'll show you what it could become.", button: "Start a project", href: "#contact" },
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
      title: "سبع مهارات، وكتاب تعاويذ واحد",
      intro: "كل علامة تجارية تحصل على المهارة التي تحتاجها، نخطط لها معًا، ونقيسها بصدق، وينفذها أشخاص يعملون بها كل يوم.",
      items: [
        { id: "development", numeral: "I", card: "الساحر", name: "المواقع والتطبيقات", description: "مواقع ومتاجر وتطبيقات ويب سريعة وثنائية اللغة، نصممها ونبنيها ونرعاها بعد الإطلاق." },
        { id: "seo", numeral: "II", card: "الدليل", name: "تحسين محركات البحث", description: "إصلاحات تقنية ومحتوى واستراتيجية بحث تجلب عملاء يبحثون عنك بالفعل." },
        { id: "video", numeral: "III", card: "صانع الأوهام", name: "مونتاج الفيديو", description: "ريلز وإعلانات وأفلام للعلامة التجارية تُوقف التمرير: مونتاج وتلوين وهندسة صوت وترجمة بالعربية والإنجليزية." },
        { id: "design", numeral: "IV", card: "الصانع", name: "الهوية والتصميم", description: "هويات بصرية وأنظمة تصميم وتصاميم حملات تجعل علامتك معروفة قبل أن يقرأ أحد كلمة." },
        { id: "performance", numeral: "V", card: "العرّاف", name: "التسويق بالأداء", description: "حملات إعلانية على جوجل وميتا وتيك توك وسناب شات، مبنية على أرقامك، وبتقارير واضحة بلا ضباب." },
        { id: "social", numeral: "VI", card: "المُنادي", name: "إدارة السوشيال ميديا", description: "استراتيجية وجدول نشر وإدارة مجتمع وتصاميم تبقي علامتك حاضرة في الحديث، بالعربية والإنجليزية." },
        { id: "content", numeral: "VII", card: "الكاتب", name: "كتابة المحتوى", description: "كلمات تبيع وتتصدر نتائج البحث: نصوص المواقع والمقالات والسكريبتات والحملات، مكتوبة لجمهورك تحديدًا." },
      ],
    },
    work: {
      eyebrow: "أعمال مختارة",
      title: "قبل التعويذة، وبعدها",
      intro: "ما كان لدى عملائنا حين جاؤونا، وما خرجوا به.",
      hoverHint: "مرّر المؤشر على مشروع لترى كيف كان قبل التعويذة",
      autoHint: "انقر على مشروع لترى كيف كان قبل التعويذة",
      before: "قبل",
      after: "بعد",
      toggleLabel: "اعرض {client} قبل إعادة التصميم وبعدها",
      // PLACEHOLDER case studies: invented brands, screenshots and numbers. Replace with real work.
      items: [
        { id: "nilewave", client: "نايل ويف", focus: 1, title: "علامة عناية بالبشرة تبيع أونلاين أخيرًا", year: "2025", services: ["design", "development", "seo"], metric: "+184%", metricLabel: "في المبيعات أونلاين خلال ستة أشهر", alt: "موقع نايل ويف الجديد: متجر عناية بالبشرة بألوان الرمل والفيروزي", beforeAlt: "موقع نايل ويف القديم: صفحة رمادية ببانر مؤقت" },
        { id: "qasr", client: "قصر", focus: 1, title: "إطلاق ملأ جدول المبيعات", year: "2025", services: ["design", "development", "video"], metric: "3.2×", metricLabel: "عملاء محتملون مؤهلون شهريًا", alt: "موقع قصر الجديد: صفحة إطلاق سكني بالأخضر الداكن والذهبي", beforeAlt: "موقع قصر القديم: صفحة رمادية ببانر مؤقت" },
        { id: "orbita", client: "أوربيتا", focus: 0.95, title: "إطلاق تطبيق نزّله الناس فعلًا", year: "2024", services: ["performance", "video", "social"], metric: "−38%", metricLabel: "في تكلفة التثبيت", alt: "موقع أوربيتا الجديد: صفحة تطبيق مالي كحلية مع التطبيق على هاتف", beforeAlt: "موقع أوربيتا القديم: صفحة رمادية ببانر مؤقت" },
        { id: "sandline", client: "ساندلاين", focus: 0.7, title: "ثلاثة مطاعم بصوت واحد", year: "2024", services: ["social", "content", "design"], metric: "1.4M", metricLabel: "شخص وصلنا إليهم في 90 يومًا", alt: "موقع ساندلاين الجديد: صفحة مطعم بلون الطين وأطباق طعام", beforeAlt: "موقع ساندلاين القديم: صفحة رمادية ببانر مؤقت" },
      ],
    },
    why: {
      eyebrow: "لماذا نطاق",
      title: "مكوّنات التعويذة",
      intro: "لا دخان ولا مرايا: أربعة أشياء نفعلها في كل مشروع.",
      points: [
        { title: "عربي وإنجليزي، وكلاهما أصلي", text: "كل كلمة تُكتب باللغة التي ستُقرأ بها. لا شيء يُترجم في اللحظة الأخيرة." },
        { title: "فريق واحد، لكل المهارات", text: "الاستراتيجية والتصميم والبرمجة والفيديو والمحتوى والإعلانات تحت سقف واحد، فلا يضيع شيء بين الوكالات." },
        { title: "أرقام تفهمها", text: "تقارير شهرية بلغة واضحة: ماذا أنفقنا، وماذا جلب، وما خطوتنا التالية." },
        { title: "مبنيّ ليدوم", text: "عمل سريع وسهل الوصول وجاهز لمحركات البحث، تملكه بالكامل، مع دعم مستمر بعد الإطلاق." },
      ],
      // PLACEHOLDER numbers: replace with Nitaq's real ones before launch.
      stats: [
        { value: 120, suffix: "+", label: "مشروع سلّمناه" },
        { value: 8, label: "سنوات من الممارسة" },
        { value: 40, suffix: "+", label: "علامة تجارية تثق بنا" },
        { value: 24, suffix: " ساعة", label: "حتى أول رد منّا" },
      ],
      // href: the contact section, once it exists.
      cta: { title: "علامتك، بعد التعويذة", text: "أخبرنا أين تقف اليوم، وسنريك ما يمكن أن تصبح عليه.", button: "ابدأ مشروعك", href: "#contact" },
    },
  },
};
