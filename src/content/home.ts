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

export type HomeContent = { hero: HeroContent };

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
  },
};
