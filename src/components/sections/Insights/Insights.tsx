import Image from "next/image";
import type { Locale } from "@/i18n/config";
import type { InsightsContent } from "@/content/home";
import { asset } from "@/lib/assets";
import { SERVICE_ICONS } from "../Services/serviceIcons";
import styles from "./insights.module.css";

// Insights: the latest articles, each with one of the services' 3D symbols as its cover. There are
// no article pages yet, so the cards say "coming soon" rather than linking nowhere.
export function Insights({
  lang,
  eyebrow,
  title,
  minutesLabel,
  soon,
  items,
}: InsightsContent & { lang: Locale }) {
  const date = new Intl.DateTimeFormat(
    lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB",
    { day: "numeric", month: "long", year: "numeric" },
  );
  return (
    <section
      id="insights"
      className={styles.insights}
      aria-labelledby="insights-title"
    >
      <header className={styles.head}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h2 id="insights-title" className={styles.title}>
          {title}
        </h2>
      </header>
      <ul className={styles.grid}>
        {items.map((it) => (
          <li key={it.title}>
            <article className={styles.card}>
              <div className={styles.cover}>
                <span className={styles.rune} aria-hidden="true" />
                <Image
                  className={styles.icon}
                  src={asset(`/services/${it.icon}.webp`)}
                  width={SERVICE_ICONS[it.icon].w}
                  height={SERVICE_ICONS[it.icon].h}
                  alt=""
                  sizes="200px"
                />
                <span className={styles.soon}>{soon}</span>
              </div>
              <div className={styles.body}>
                <p className={styles.meta}>
                  <span className={styles.category}>{it.category}</span>
                  <time dateTime={it.date}>
                    {date.format(new Date(it.date))}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span>
                    {it.minutes} {minutesLabel}
                  </span>
                </p>
                <h3 className={styles.cardTitle}>{it.title}</h3>
                <p className={styles.excerpt}>{it.excerpt}</p>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
