import { Amiri, Cormorant_Garamond } from "next/font/google";

// The spellbook's hand: an old-style serif for each script. Only this section uses them, so they
// aren't preloaded with the page; they arrive while the reader is still above.
export const bookLatin = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  variable: "--font-book-latin",
  display: "swap",
  preload: false,
});

export const bookArabic = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-book-arabic",
  display: "swap",
  preload: false,
});
