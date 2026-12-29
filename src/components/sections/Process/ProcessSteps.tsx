"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import type { ProcessStep } from "@/content/home";
import styles from "./process.module.css";

// The step cards. They scroll up over the big word on their own (it's sticky, they aren't); on top
// of that each one rises a little faster than the page as it comes in, so it seems to float up
// into place. Without JS or with reduced motion they simply scroll.
export function ProcessSteps({
  steps,
  stepLabel,
}: {
  steps: ProcessStep[];
  stepLabel: string;
}) {
  const rootRef = useRef<HTMLOListElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      rootRef
        .current!.querySelectorAll<HTMLElement>("[data-step]")
        .forEach((card) =>
          gsap.fromTo(
            card,
            { y: 160, opacity: 0.15 },
            {
              y: 0,
              opacity: 1,
              ease: "none",
              scrollTrigger: {
                trigger: card,
                start: "top bottom",
                end: "top 45%",
                scrub: 0.6,
              },
            },
          ),
        );
    },
    { scope: rootRef },
  );

  return (
    <ol ref={rootRef} className={styles.steps}>
      {steps.map((s, i) => {
        const nn = String(i + 1).padStart(2, "0");
        return (
          <li key={i} className={`${styles.card} potion`} data-step>
            <span className={styles.label}>{stepLabel.replace("{n}", nn)}</span>
            <h3 className={styles.stepTitle}>{s.title}</h3>
            <p className={styles.stepText}>{s.text}</p>
            <span className={styles.bigNum} aria-hidden="true">
              <i>#.</i>
              {nn}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
