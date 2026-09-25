// English is the primary language; Arabic is built alongside it, not after it.
export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

// Set by the language switcher so a visitor's explicit choice beats their browser.
export const LOCALE_COOKIE = "NITAQ_LOCALE";

export const localeMeta: Record<Locale, { dir: "ltr" | "rtl"; label: string }> = {
  en: { dir: "ltr", label: "English" },
  ar: { dir: "rtl", label: "العربية" },
};

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);
