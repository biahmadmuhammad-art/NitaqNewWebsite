import type { Locale } from "@/i18n/config";
import type { TeamContent } from "@/content/home";
import { TeamGrid } from "./TeamGrid";
import styles from "./team.module.css";

// The team: the people from the hero, each on a card; the portrait turns into their wizard.
export function Team({ lang, ...content }: TeamContent & { lang: Locale }) {
  return (
    <section id="team" className={styles.team} aria-labelledby="team-title">
      <header className={styles.head}>
        <div>
          <p className={styles.eyebrow}>{content.eyebrow}</p>
          <h2 id="team-title" className={styles.title}>
            {content.title}
          </h2>
        </div>
        <div>
          <p className={styles.intro}>{content.intro}</p>
          <p className={styles.hint}>
            <span className={styles.hintHover}>{content.hoverHint}</span>
            <span className={styles.hintTap}>{content.tapHint}</span>
          </p>
        </div>
      </header>
      <TeamGrid lang={lang} members={content.members} />
    </section>
  );
}
