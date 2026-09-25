import "server-only";
import type { Locale } from "./config";

// Interface copy only (labels, buttons, aria text). Page content moves to Payload later.
const dictionaries = {
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  ar: () => import("./dictionaries/ar.json").then((m) => m.default),
};

export type Dictionary = Awaited<ReturnType<(typeof dictionaries)["en"]>>;

export const getDictionary = (locale: Locale): Promise<Dictionary> => dictionaries[locale]();
