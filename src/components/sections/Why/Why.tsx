import type { Locale } from "@/i18n/config";
import type { WhyContent } from "@/content/home";
import { bookArabic, bookLatin } from "./bookFonts";
import { WhyBody } from "./WhyBody";
import styles from "./why.module.css";

// Why Nitaq: the four differentiators around an old spellbook, the numbers, and a call to act.
export function Why({ lang, ...content }: WhyContent & { lang: Locale }) {
  return (
    <section
      id="why"
      className={`${styles.why} ${bookLatin.variable} ${bookArabic.variable}`}
      aria-labelledby="why-title"
    >
      <span className={styles.dimVeil} aria-hidden="true" />
      <span className={styles.lightLayer} aria-hidden="true" />
      <span className={styles.motes} aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ "--i": i } as React.CSSProperties} />
        ))}
      </span>
      <header className={styles.head}>
        <p className={styles.eyebrow}>{content.eyebrow}</p>
        <h2 id="why-title" className={styles.title}>
          {content.title}
        </h2>
        <p className={styles.intro}>{content.intro}</p>
      </header>
      <WhyBody lang={lang} content={content} />
    </section>
  );
}
