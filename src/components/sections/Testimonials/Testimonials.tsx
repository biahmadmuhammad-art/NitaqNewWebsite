import type { Locale } from "@/i18n/config";
import type { TestimonialsContent } from "@/content/home";
import { bookArabic, bookLatin } from "../Why/bookFonts";
import { TestimonialsQuotes } from "./TestimonialsQuotes";
import styles from "./testimonials.module.css";

// Kind words: one quote at a time, written large in the book's hand. Each goes up in the hero's
// smoke and the next one forms out of it.
export function Testimonials({
  lang,
  ...content
}: TestimonialsContent & { lang: Locale }) {
  return (
    <section
      className={`${styles.testimonials} ${bookLatin.variable} ${bookArabic.variable}`}
      aria-labelledby="testimonials-title"
    >
      <TestimonialsQuotes
        lang={lang}
        content={content}
        header={
          <header className={styles.head}>
            <p className={styles.eyebrow}>{content.eyebrow}</p>
            <h2 id="testimonials-title" className={styles.title}>
              {content.title}
            </h2>
          </header>
        }
      />
    </section>
  );
}
