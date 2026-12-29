import type { FAQPage } from "schema-dts";
import type { FaqContent } from "@/content/home";
import { JsonLd } from "@/components/seo/JsonLd";
import { FaqList } from "./FaqList";
import styles from "./faq.module.css";

// Questions and answers, one open at a time; also given to search engines as FAQPage data.
export function Faq({ eyebrow, title, intro, items }: FaqContent) {
  return (
    <section id="faq" className={styles.faq} aria-labelledby="faq-title">
      <JsonLd<FAQPage>
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((it) => ({
            "@type": "Question",
            name: it.q,
            acceptedAnswer: { "@type": "Answer", text: it.a },
          })),
        }}
      />
      <header className={styles.head}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h2 id="faq-title" className={styles.title}>
          {title}
        </h2>
        <p className={styles.intro}>{intro}</p>
      </header>
      <FaqList items={items} />
    </section>
  );
}
