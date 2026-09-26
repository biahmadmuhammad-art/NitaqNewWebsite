import type { Locale } from "@/i18n/config";
import type { ServiceItem, WorkContent } from "@/content/home";
import { WorkGrid } from "./WorkGrid";
import styles from "./work.module.css";

// Selected work: each project's old site turns into the one we built, with the hero's spell.
// The heading is the grid's first cell, beside the first projects.
export function Work({ lang, services, ...content }: WorkContent & { lang: Locale; services: ServiceItem[] }) {
  return (
    <section className={styles.work} aria-labelledby="work-title">
      <span className={styles.glow} aria-hidden="true" />
      <WorkGrid
        lang={lang}
        content={content}
        services={services}
        header={
          <header className={styles.head}>
            <p className={styles.eyebrow}>{content.eyebrow}</p>
            <h2 id="work-title" className={styles.title}>
              {content.title}
            </h2>
            <p className={styles.intro}>{content.intro}</p>
            <p className={styles.hint}>
              <span className={styles.hintHover}>{content.hoverHint}</span>
              <span className={styles.hintAuto}>{content.autoHint}</span>
            </p>
          </header>
        }
      />
    </section>
  );
}
