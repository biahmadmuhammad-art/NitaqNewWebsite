import type { ClientLogo, LogosContent } from "@/content/home";
import { asset } from "@/lib/assets";
import styles from "./logos.module.css";

// Client logos in an endless strip. The list is rendered twice (the copy hidden from assistive
// tech) and the track slides by exactly one copy, so the loop is seamless. CSS-only motion; it
// stops on hover/focus, with the page's one pause button (in the hero, which sets
// html[data-motion="paused"]), and entirely under reduced motion.

// Placeholder marks: five simple shapes cycling, echoing the ornaments' geometry.
const SHAPES = [
  <circle key="c" cx="12" cy="12" r="8" />,
  <rect
    key="d"
    x="6"
    y="6"
    width="12"
    height="12"
    transform="rotate(45 12 12)"
  />,
  <path key="t" d="M12 4 21 19H3Z" />,
  <g key="o">
    <circle cx="8" cy="12" r="4" />
    <circle cx="16" cy="12" r="4" />
  </g>,
  <path key="a" d="M4 17a8 8 0 0 1 16 0" fill="none" strokeWidth="3" />,
];

function Mark({ logo, index }: { logo: ClientLogo; index: number }) {
  if (logo.src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- small SVG/PNG marks, no optimisation needed
      <img
        className={styles.img}
        src={logo.src.startsWith("/") ? asset(logo.src) : logo.src}
        alt={logo.name}
        loading="lazy"
        decoding="async"
      />
    );
  }
  return (
    // Logos never mirror in RTL.
    <span className={styles.placeholder} dir="ltr">
      <svg viewBox="0 0 24 24" className={styles.shape} aria-hidden="true">
        {SHAPES[index % SHAPES.length]}
      </svg>
      <span>{logo.name}</span>
    </span>
  );
}

export function Logos({ title, logos }: LogosContent) {
  const row = (copy: boolean) => (
    <ul className={styles.list} aria-hidden={copy || undefined}>
      {logos.map((logo, i) => (
        <li key={`${logo.name}-${copy}`} className={styles.item}>
          <Mark logo={logo} index={i} />
        </li>
      ))}
    </ul>
  );

  return (
    <section className={styles.logos} aria-labelledby="clients-title">
      <div className={styles.head}>
        <h2 id="clients-title" className={styles.title}>
          {title}
        </h2>
      </div>
      <div className={styles.viewport}>
        <div className={styles.track}>
          {row(false)}
          {row(true)}
        </div>
      </div>
    </section>
  );
}
