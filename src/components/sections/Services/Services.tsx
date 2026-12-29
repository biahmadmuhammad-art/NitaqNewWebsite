import type { ServicesContent } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { ServicesDeck } from "./ServicesDeck";
import styles from "./services.module.css";

export function Services({
  eyebrow,
  title,
  intro,
  items,
  lang,
}: ServicesContent & { lang: Locale }) {
  return (
    <section
      id="services"
      className={styles.services}
      aria-labelledby="services-title"
    >
      <ServicesDeck
        items={items}
        lang={lang}
        header={
          <header className={styles.head}>
            <p className={styles.eyebrow}>{eyebrow}</p>
            <h2 id="services-title" className={styles.title}>
              {title}
            </h2>
            <p className={styles.intro}>{intro}</p>
          </header>
        }
      />
    </section>
  );
}
