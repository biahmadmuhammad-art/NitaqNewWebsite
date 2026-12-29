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
/** A case study. Its full-length page screenshot lives at /public/work/<id>-site.webp. */
export type WorkItem = {
  id: WorkId;
  client: string;
  /** Which part of the page's width stays in view when the card zooms in (0 = left, 1 = right). */
  focus: number;
  title: string;
  year: string;
  services: ServiceId[];
  /** The headline result, e.g. "+184%", and what it measures. */
  metric: string;
  metricLabel: string;
  alt: string;
};

export type WorkContent = {
  eyebrow: string;
  title: string;
  intro: string;
  /** How to look inside a project: hover (mouse) or tap (touch). */
  hoverHint: string;
  autoHint: string;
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

export type ProcessStep = { title: string; text: string };

export type ProcessContent = {
  /** The big word the steps scroll over. */
  title: string;
  /** Each card's small label; {n} is the step number, e.g. "( {n}. - Step )". */
  stepLabel: string;
  steps: ProcessStep[];
};

export type Testimonial = { quote: string; name: string; role: string; client: string };

export type TestimonialsContent = {
  eyebrow: string;
  title: string;
  prev: string;
  next: string;
  items: Testimonial[];
};

export type TeamMember = { id: CharacterId; name: string; role: string; wizardRole: string; bio: string };
export type TeamContent = { eyebrow: string; title: string; intro: string; hoverHint: string; tapHint: string; members: TeamMember[] };

export type Insight = { title: string; excerpt: string; category: string; date: string; minutes: number; icon: ServiceId };
export type InsightsContent = { eyebrow: string; title: string; minutesLabel: string; soon: string; items: Insight[] };

export type FaqItem = { q: string; a: string };
export type FaqContent = { eyebrow: string; title: string; intro: string; items: FaqItem[] };

export type ContactContent = {
  eyebrow: string;
  title: string;
  text: string;
  whatsappLabel: string;
  /** International format, digits only (wa.me link). */
  whatsapp: string;
  whatsappMessage: string;
  emailLabel: string;
  email: string;
  nav: { label: string; href: string }[];
  socialLabel: string;
  socials: { name: string; href: string }[];
  rights: string;
  backToTop: string;
  /** The footer's column headings, and its closing line. */
  footer: { studio: string; services: string; follow: string; contact: string; made: string };
};

/** "The potion": the visitor picks a wish, the potion brews, and its formula (the services) appears. */
export type Wish = { wish: string; spell: ServiceId[]; answer: string };
export type MindContent = { eyebrow: string; title: string; subtitle: string; prompt: string; spellLabel: string; cta: string; wishes: Wish[] };

export type MenuContent = { open: string; close: string; cta: string; label: string; links: { label: string; href: string }[] };

export type HomeContent = {
  hero: HeroContent;
  logos: LogosContent;
  services: ServicesContent;
  work: WorkContent;
  why: WhyContent;
  process: ProcessContent;
  testimonials: TestimonialsContent;
  team: TeamContent;
  insights: InsightsContent;
  faq: FaqContent;
  contact: ContactContent;
  menu: MenuContent;
  mind: MindContent;
};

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
      title: "Spells we've cast",
      intro: "Brands we've worked our craft on. Look inside each one.",
      hoverHint: "Hover a project to look inside",
      autoHint: "Tap a project to look inside",
      // PLACEHOLDER case studies: invented brands, screenshots and numbers. Replace with real work.
      items: [
        { id: "nilewave", client: "Nilewave", focus: 0.35, title: "A skincare brand that finally sells online", year: "2025", services: ["design", "development", "seo"], metric: "+184%", metricLabel: "online sales in six months", alt: "Nilewave's website: a calm sand-and-teal skincare store" },
        { id: "qasr", client: "Qasr", focus: 0.35, title: "A launch that filled the sales calendar", year: "2025", services: ["design", "development", "video"], metric: "3.2×", metricLabel: "qualified leads per month", alt: "Qasr's website: a dark green and gold residential launch page" },
        { id: "orbita", client: "Orbita", focus: 0.35, title: "An app launch people actually downloaded", year: "2024", services: ["performance", "video", "social"], metric: "−38%", metricLabel: "cost per install", alt: "Orbita's website: a navy fintech landing page with the app on a phone" },
        { id: "sandline", client: "Sandline", focus: 0.35, title: "Three restaurants, one voice", year: "2024", services: ["social", "content", "design"], metric: "1.4M", metricLabel: "people reached in 90 days", alt: "Sandline's website: a terracotta restaurant page with plates of food" },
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
    process: {
      title: "Our Process",
      stepLabel: "( {n}. - Step )",
      steps: [
        { title: "Discover & plan", text: "We listen, study your market and audit what you have, then set a clear plan: goals, audience, channels and budget." },
        { title: "Create", text: "Design, code, video and copy made together, and reviewed with you at every milestone." },
        { title: "Launch & grow", text: "We launch with testing and tracking, then measure, report monthly in plain language and keep improving." },
      ],
    },
    testimonials: {
      eyebrow: "Kind words",
      title: "What our clients say once the smoke clears",
      prev: "Previous testimonial",
      next: "Next testimonial",
      // PLACEHOLDER testimonials: invented people for the placeholder projects. Replace with real, approved quotes.
      items: [
        { quote: "They rebuilt our store in Arabic and English and sales took off. It finally feels like the brand we always had in mind.", name: "Mariam Adel", role: "Founder", client: "Nilewave" },
        { quote: "The launch film and the landing page filled our sales calendar in the first month. Clear reports, no surprises.", name: "Karim Hassan", role: "Sales director", client: "Qasr" },
        { quote: "Our cost per install dropped by more than a third. They think in numbers and still care about every frame.", name: "Youssef Nabil", role: "Head of growth", client: "Orbita" },
        { quote: "Three restaurants, three audiences, one voice. Our social pages finally sound like us.", name: "Salma Farouk", role: "Marketing manager", client: "Sandline" },
      ],
    },
    // PLACEHOLDER names and bios (the portraits are the hero's characters). Replace with the real team.
    team: {
      eyebrow: "The team",
      title: "The wizards behind the work",
      intro: "A small team that does it all, in two languages.",
      hoverHint: "Hover a portrait to see the wizard",
      tapHint: "Tap a portrait to see the wizard",
      members: [
        { id: "writer", name: "Nour Hamdy", role: "Content writer", wizardRole: "Word Wizard", bio: "Writes the words that sell, in Arabic and English." },
        { id: "developer", name: "Ahmad Muhammad", role: "Developer", wizardRole: "Code Wizard", bio: "Builds fast, bilingual websites and stores." },
        { id: "designer", name: "Omar Tarek", role: "Designer", wizardRole: "Pixel Wizard", bio: "Shapes identities and interfaces people remember." },
      ],
    },
    // PLACEHOLDER articles (no article pages yet).
    insights: {
      eyebrow: "Insights",
      title: "Notes from the spellbook",
      minutesLabel: "min read",
      soon: "Coming soon",
      items: [
        { title: "Why your Arabic website needs more than a translation", excerpt: "How Gulf and Egyptian readers scan a page, and what it means for layout, type and copy.", category: "Websites", date: "2026-09-10", minutes: 6, icon: "development" },
        { title: "Five SEO fixes that pay back in a month", excerpt: "The technical basics most brands skip, from page speed to hreflang.", category: "SEO", date: "2026-08-22", minutes: 5, icon: "seo" },
        { title: "The first three seconds of a reel", excerpt: "What stops the scroll, and how we cut short videos for ads that convert.", category: "Video", date: "2026-08-03", minutes: 4, icon: "video" },
      ],
    },
    faq: {
      eyebrow: "FAQ",
      title: "Questions, answered",
      intro: "Can't find yours? Ask us on WhatsApp.",
      items: [
        { q: "How long does a website take?", a: "Most websites take four to seven weeks from the first call to launch. Stores and web apps take longer; we'll give you a clear timeline after the first meeting." },
        { q: "Do you work in both Arabic and English?", a: "Yes. Everything we make is written and designed natively in both languages, not translated at the end." },
        { q: "How much does a project cost?", a: "It depends on what you need. After a short call we send a fixed proposal with a clear scope, so there are no surprises." },
        { q: "Do you only work with companies in Egypt?", a: "No. We work with brands across Egypt and the Gulf, and anywhere else that speaks Arabic or English." },
        { q: "What happens after launch?", a: "We stay on: monthly support, reports and improvements, or a handover with training if your team will run it." },
        { q: "Can you manage our ads and social media too?", a: "Yes. Performance marketing, social media and content are services on their own or part of the same plan." },
      ],
    },
    contact: {
      eyebrow: "Start a project",
      title: "Ready for your spell?",
      text: "Tell us about your brand and where you want it to go. We reply within a day.",
      whatsappLabel: "Chat on WhatsApp",
      whatsapp: "201000000000", // PLACEHOLDER number
      whatsappMessage: "Hi Nitaq, I'd like to talk about a project.",
      emailLabel: "or email us",
      email: "hello@nitaq.agency", // PLACEHOLDER address
      nav: [
        { label: "Services", href: "#services" },
        { label: "Work", href: "#work" },
        { label: "Process", href: "#process" },
        { label: "Team", href: "#team" },
        { label: "FAQ", href: "#faq" },
      ],
      socialLabel: "Follow us",
      // PLACEHOLDER profiles
      socials: [
        { name: "Instagram", href: "https://instagram.com/" },
        { name: "TikTok", href: "https://tiktok.com/" },
        { name: "LinkedIn", href: "https://linkedin.com/" },
        { name: "Behance", href: "https://behance.net/" },
      ],
      rights: "All rights reserved.",
      backToTop: "Back to top",
      footer: { studio: "Studio", services: "Services", follow: "Follow us", contact: "Contact", made: "Made with a little magic in Cairo" },
    },
    menu: {
      open: "Menu",
      close: "Close",
      cta: "Start a project",
      label: "Site menu",
      links: [
        { label: "Services", href: "#services" },
        { label: "Work", href: "#work" },
        { label: "Why Nitaq", href: "#why" },
        { label: "Process", href: "#process" },
        { label: "Team", href: "#team" },
        { label: "FAQ", href: "#faq" },
      ],
    },
    mind: {
      eyebrow: "The magic formula",
      title: "What do you wish for your brand?",
      subtitle: "Pick a wish, and watch the potion brew.",
      prompt: "Choose a wish",
      spellLabel: "The formula",
      cta: "Brew this for me",
      wishes: [
        { wish: "More sales", spell: ["performance", "seo", "development"], answer: "A store that converts, ads that pay for themselves, and search that brings people ready to buy." },
        { wish: "A brand people remember", spell: ["design", "content", "video"], answer: "An identity with a story, words people repeat, and films that stay with them." },
        { wish: "To launch, fast", spell: ["development", "design", "social"], answer: "A bilingual website in weeks, a look ready on day one, and a launch people talk about." },
        { wish: "To be found on Google", spell: ["seo", "content"], answer: "Technical SEO done right, and content your customers are already searching for." },
        { wish: "Social media that grows", spell: ["social", "video", "content"], answer: "A clear calendar, reels that stop the scroll, and a community that answers back." },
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
      title: "تعاويذ ألقيناها",
      intro: "علامات تجارية صنعنا لها سحرها. ادخل وتجوّل في كل منها.",
      hoverHint: "مرّر المؤشر على مشروع لتتجوّل فيه",
      autoHint: "انقر على مشروع لتتجوّل فيه",
      // PLACEHOLDER case studies: invented brands, screenshots and numbers. Replace with real work.
      items: [
        { id: "nilewave", client: "نايل ويف", focus: 0.35, title: "علامة عناية بالبشرة تبيع أونلاين أخيرًا", year: "2025", services: ["design", "development", "seo"], metric: "+184%", metricLabel: "في المبيعات أونلاين خلال ستة أشهر", alt: "موقع نايل ويف: متجر عناية بالبشرة بألوان الرمل والفيروزي" },
        { id: "qasr", client: "قصر", focus: 0.35, title: "إطلاق ملأ جدول المبيعات", year: "2025", services: ["design", "development", "video"], metric: "3.2×", metricLabel: "عملاء محتملون مؤهلون شهريًا", alt: "موقع قصر: صفحة إطلاق سكني بالأخضر الداكن والذهبي" },
        { id: "orbita", client: "أوربيتا", focus: 0.35, title: "إطلاق تطبيق نزّله الناس فعلًا", year: "2024", services: ["performance", "video", "social"], metric: "−38%", metricLabel: "في تكلفة التثبيت", alt: "موقع أوربيتا: صفحة تطبيق مالي كحلية مع التطبيق على هاتف" },
        { id: "sandline", client: "ساندلاين", focus: 0.35, title: "ثلاثة مطاعم بصوت واحد", year: "2024", services: ["social", "content", "design"], metric: "1.4M", metricLabel: "شخص وصلنا إليهم في 90 يومًا", alt: "موقع ساندلاين: صفحة مطعم بلون الطين وأطباق طعام" },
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
    process: {
      title: "طريقة عملنا",
      stepLabel: "( الخطوة {n} )",
      steps: [
        { title: "نكتشف ونخطّط", text: "نستمع وندرس سوقك ونراجع ما لديك، ثم نضع خطة واضحة: الأهداف والجمهور والقنوات والميزانية." },
        { title: "نصنع", text: "التصميم والبرمجة والفيديو والمحتوى تُصنع معًا، ونراجعها معك عند كل مرحلة." },
        { title: "نُطلق وننمو", text: "نُطلق مع الاختبار والتتبّع، ثم نقيس ونرسل تقريرًا شهريًا بلغة واضحة ونواصل التحسين." },
      ],
    },
    testimonials: {
      eyebrow: "كلمات طيبة",
      title: "ماذا يقول عملاؤنا حين ينقشع الدخان",
      prev: "الرأي السابق",
      next: "الرأي التالي",
      // PLACEHOLDER testimonials: invented people for the placeholder projects. Replace with real, approved quotes.
      items: [
        { quote: "أعادوا بناء متجرنا بالعربية والإنجليزية فارتفعت المبيعات. أخيرًا صارت علامتنا كما تخيّلناها دائمًا.", name: "مريم عادل", role: "المؤسِّسة", client: "نايل ويف" },
        { quote: "فيلم الإطلاق وصفحة الهبوط ملآ جدول المبيعات في الشهر الأول. تقارير واضحة، بلا مفاجآت.", name: "كريم حسن", role: "مدير المبيعات", client: "قصر" },
        { quote: "انخفضت تكلفة التثبيت بأكثر من الثلث. يفكّرون بالأرقام، ويهتمون بكل تفصيلة مع ذلك.", name: "يوسف نبيل", role: "رئيس النمو", client: "أوربيتا" },
        { quote: "ثلاثة مطاعم، وثلاثة جماهير، وصوت واحد. صفحاتنا على السوشيال أخيرًا تشبهنا.", name: "سلمى فاروق", role: "مديرة التسويق", client: "ساندلاين" },
      ],
    },
    // PLACEHOLDER names and bios (the portraits are the hero's characters). Replace with the real team.
    team: {
      eyebrow: "الفريق",
      title: "السحرة وراء العمل",
      intro: "فريق صغير يصنع كل شيء، بلغتين.",
      hoverHint: "مرّر المؤشر على صورة لترى الساحر",
      tapHint: "انقر على صورة لترى الساحر",
      members: [
        { id: "writer", name: "نور حمدي", role: "كاتبة محتوى", wizardRole: "ساحرة الكلمات", bio: "تكتب الكلمات التي تبيع، بالعربية والإنجليزية." },
        { id: "developer", name: "أحمد محمد", role: "مطوّر", wizardRole: "ساحر الأكواد", bio: "يبني مواقع ومتاجر سريعة وثنائية اللغة." },
        { id: "designer", name: "عمر طارق", role: "مصمّم", wizardRole: "ساحر البكسل", bio: "يصنع هويات وواجهات لا تُنسى." },
      ],
    },
    // PLACEHOLDER articles (no article pages yet).
    insights: {
      eyebrow: "مقالات",
      title: "ملاحظات من كتاب التعاويذ",
      minutesLabel: "دقائق قراءة",
      soon: "قريبًا",
      items: [
        { title: "لماذا يحتاج موقعك العربي أكثر من ترجمة", excerpt: "كيف يقرأ الجمهور في الخليج ومصر الصفحة، وماذا يعني ذلك للتصميم والخط والمحتوى.", category: "المواقع", date: "2026-09-10", minutes: 6, icon: "development" },
        { title: "خمسة إصلاحات SEO تؤتي ثمارها خلال شهر", excerpt: "الأساسيات التقنية التي تتجاهلها معظم العلامات، من سرعة الصفحة إلى hreflang.", category: "SEO", date: "2026-08-22", minutes: 5, icon: "seo" },
        { title: "أول ثلاث ثوانٍ في الريلز", excerpt: "ما الذي يوقف التمرير، وكيف نقصّ الفيديوهات القصيرة لإعلانات تحقق نتائج.", category: "فيديو", date: "2026-08-03", minutes: 4, icon: "video" },
      ],
    },
    faq: {
      eyebrow: "أسئلة شائعة",
      title: "أسئلة، وإجاباتها",
      intro: "لم تجد سؤالك؟ اسألنا على واتساب.",
      items: [
        { q: "كم يستغرق تنفيذ الموقع؟", a: "معظم المواقع تستغرق من أربعة إلى سبعة أسابيع من أول مكالمة حتى الإطلاق. المتاجر وتطبيقات الويب تأخذ وقتًا أطول، وسنعطيك جدولًا واضحًا بعد أول اجتماع." },
        { q: "هل تعملون بالعربية والإنجليزية؟", a: "نعم. كل ما نصنعه يُكتب ويُصمَّم أصلًا باللغتين، ولا يُترجم في النهاية." },
        { q: "كم تكلفة المشروع؟", a: "يعتمد على احتياجك. بعد مكالمة قصيرة نرسل عرضًا ثابتًا بنطاق واضح، فلا مفاجآت." },
        { q: "هل تعملون مع شركات في مصر فقط؟", a: "لا. نعمل مع علامات في مصر والخليج، وفي أي مكان يتحدث العربية أو الإنجليزية." },
        { q: "ماذا يحدث بعد الإطلاق؟", a: "نبقى معك: دعم شهري وتقارير وتحسينات، أو تسليم مع تدريب إذا كان فريقك سيتولى الإدارة." },
        { q: "هل يمكنكم إدارة الإعلانات والسوشيال ميديا أيضًا؟", a: "نعم. التسويق بالأداء والسوشيال ميديا والمحتوى خدمات مستقلة أو جزء من الخطة نفسها." },
      ],
    },
    contact: {
      eyebrow: "ابدأ مشروعك",
      title: "مستعد لتعويذتك؟",
      text: "أخبرنا عن علامتك وإلى أين تريد أن تصل بها. نرد خلال يوم.",
      whatsappLabel: "تحدّث معنا على واتساب",
      whatsapp: "201000000000", // PLACEHOLDER number
      whatsappMessage: "مرحبًا نطاق، أود التحدث عن مشروع.",
      emailLabel: "أو راسلنا",
      email: "hello@nitaq.agency", // PLACEHOLDER address
      nav: [
        { label: "الخدمات", href: "#services" },
        { label: "أعمالنا", href: "#work" },
        { label: "طريقة العمل", href: "#process" },
        { label: "الفريق", href: "#team" },
        { label: "الأسئلة الشائعة", href: "#faq" },
      ],
      socialLabel: "تابعنا",
      // PLACEHOLDER profiles
      socials: [
        { name: "Instagram", href: "https://instagram.com/" },
        { name: "TikTok", href: "https://tiktok.com/" },
        { name: "LinkedIn", href: "https://linkedin.com/" },
        { name: "Behance", href: "https://behance.net/" },
      ],
      rights: "جميع الحقوق محفوظة.",
      backToTop: "العودة للأعلى",
      footer: { studio: "الاستوديو", services: "الخدمات", follow: "تابعنا", contact: "تواصل معنا", made: "صُنع بقليل من السحر في القاهرة" },
    },
    menu: {
      open: "القائمة",
      close: "إغلاق",
      cta: "ابدأ مشروعك",
      label: "قائمة الموقع",
      links: [
        { label: "الخدمات", href: "#services" },
        { label: "أعمالنا", href: "#work" },
        { label: "لماذا نطاق", href: "#why" },
        { label: "طريقة العمل", href: "#process" },
        { label: "الفريق", href: "#team" },
        { label: "الأسئلة الشائعة", href: "#faq" },
      ],
    },
    mind: {
      eyebrow: "التركيبة السحرية",
      title: "ماذا تتمنى لعلامتك؟",
      subtitle: "اختر أمنية، وشاهد الجرعة وهي تُحضَّر.",
      prompt: "اختر أمنية",
      spellLabel: "التركيبة",
      cta: "حضّرها لي",
      wishes: [
        { wish: "مبيعات أكثر", spell: ["performance", "seo", "development"], answer: "متجر يحوّل الزوار إلى عملاء، وإعلانات تدفع ثمنها، وبحث يجلب من هو مستعد للشراء." },
        { wish: "علامة لا تُنسى", spell: ["design", "content", "video"], answer: "هوية لها قصة، وكلمات يرددها الناس، وأفلام تبقى في الذاكرة." },
        { wish: "إطلاق سريع", spell: ["development", "design", "social"], answer: "موقع ثنائي اللغة خلال أسابيع، وهوية جاهزة من اليوم الأول، وإطلاق يتحدث عنه الناس." },
        { wish: "أن يجدني الناس على جوجل", spell: ["seo", "content"], answer: "SEO تقني متقن، ومحتوى يبحث عنه عملاؤك بالفعل." },
        { wish: "سوشيال ميديا تنمو", spell: ["social", "video", "content"], answer: "جدول نشر واضح، وريلز توقف التمرير، ومجتمع يتفاعل معك." },
      ],
    },
  },
};
