import styles from "./why.module.css";

// Ink drawings for the spellbook's left-hand pages, one per reason (in content order), plus the
// flourish under each title. Plain strokes in ink brown; the `gild` strokes are lime and glow
// when their spread is open.

const EMBLEMS: React.ReactNode[] = [
  // I — Arabic and English, both native: an unrolled scroll marked A and ع, a quill across it.
  <>
    <path d="M18 44h84a5 5 0 0 1 0 10H18a5 5 0 0 1 0-10zM18 94h84a5 5 0 0 1 0 10H18a5 5 0 0 1 0-10z" />
    <path d="M24 54v40M96 54v40" />
    <path d="M60 62v26" className={styles.inkFaint} />
    <path d="M33 88l9-24 9 24M36.5 80h11" className={styles.inkThin} />
    <path
      d="M84 67c-6-4-13 1-9 7 3 4 9 3 12 0M75 75c-6 2-7 10-2 13 5 3 11 1 13-3"
      className={styles.gild}
    />
    <path d="M104 8c-16 4-28 18-32 38 11-6 24-20 32-38z" />
    <path d="M104 8L66 52" className={styles.inkThin} />
  </>,
  // II — One team, every craft: seven stars on one ring.
  <>
    <circle cx="60" cy="62" r="36" />
    <circle cx="60" cy="62" r="28" className={styles.inkFaint} />
    {Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
      const x = 60 + Math.cos(a) * 36,
        y = 62 + Math.sin(a) * 36;
      return (
        <path
          key={i}
          d={`M${x} ${y - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z`}
          className={styles.gild}
        />
      );
    })}
    <path d="M60 44l4 12 12 6-12 6-4 12-4-12-12-6 12-6z" />
  </>,
  // III — Numbers you can read: a hand-drawn chart, rising.
  <>
    <path d="M22 100h78M22 100V24" />
    <path
      d="M32 100V78M48 100V66M64 100V56M80 100V40"
      className={styles.inkThick}
    />
    <path d="M28 74l18-12 16 6 26-30" className={styles.gild} />
    <path d="M82 36l7-3-1 8" className={styles.gild} />
    <path d="M22 84h4M22 68h4M22 52h4M22 36h4" className={styles.inkFaint} />
  </>,
  // IV — Built to last: a stone arch held by its keystone.
  <>
    <path d="M24 104V62a36 36 0 0 1 72 0v42" />
    <path d="M36 104V64a24 24 0 0 1 48 0v40" />
    <path
      d="M24 72h12M84 72h12M26 54l11 5M94 54l-11 5M38 36l8 9M82 36l-8 9"
      className={styles.inkFaint}
    />
    <path d="M54 26h12l-2 14h-8z" className={styles.gild} />
    <path d="M18 104h84" />
  </>,
];

export function BookEmblem({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 120 120" className={styles.emblem} aria-hidden="true">
      <g className={styles.ink}>{EMBLEMS[index]}</g>
    </svg>
  );
}

export function BookFlourish() {
  return (
    <svg viewBox="0 0 160 16" className={styles.flourish} aria-hidden="true">
      <path d="M4 8h54M102 8h54" className={styles.inkFaint} />
      <path d="M58 8c6-8 14-8 22 0s16 8 22 0M80 3l2.5 5L80 13l-2.5-5z" />
    </svg>
  );
}
