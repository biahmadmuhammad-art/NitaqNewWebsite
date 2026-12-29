"use client";

import { useState } from "react";
import type { FaqItem } from "@/content/home";
import styles from "./faq.module.css";

// The questions: buttons that open their answer (one at a time; the first starts open). Answers
// are always in the page, for search engines and for anyone without JS.
export function FaqList({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState(0);
  return (
    <ul className={styles.list}>
      {items.map((it, i) => {
        const on = i === open;
        return (
          <li key={i} className={styles.item} data-on={on}>
            <h3 className={styles.q}>
              <button
                type="button"
                className={styles.trigger}
                aria-expanded={on}
                aria-controls={`faq-a-${i}`}
                onClick={() => setOpen(on ? -1 : i)}
              >
                <span className={styles.num} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className={styles.qText}>{it.q}</span>
                <span className={styles.sign} aria-hidden="true" />
              </button>
            </h3>
            <div className={styles.answerWrap} id={`faq-a-${i}`}>
              <p className={styles.answer}>{it.a}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
