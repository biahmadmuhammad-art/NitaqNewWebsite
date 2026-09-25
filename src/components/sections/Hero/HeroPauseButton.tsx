"use client";

import { useState } from "react";
import styles from "./hero.module.css";

export const HERO_PAUSE_EVENT = "nitaq:hero-pause";

// The hero moves on its own (rotating titles, auto-transforming characters), so it needs a way to
// stop it (WCAG 2.2.2). The headline and the stage both listen for this event on the section.
export function HeroPauseButton({ pauseLabel, playLabel }: { pauseLabel: string; playLabel: string }) {
  const [paused, setPaused] = useState(false);

  return (
    <button
      type="button"
      className={styles.pause}
      aria-pressed={paused}
      aria-label={paused ? playLabel : pauseLabel}
      onClick={(e) => {
        const next = !paused;
        setPaused(next);
        e.currentTarget.closest("section")?.dispatchEvent(new CustomEvent(HERO_PAUSE_EVENT, { detail: { paused: next } }));
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" width="14" height="14">
        {paused ? <path d="M8 5v14l11-7z" fill="currentColor" /> : <path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" />}
      </svg>
    </button>
  );
}
