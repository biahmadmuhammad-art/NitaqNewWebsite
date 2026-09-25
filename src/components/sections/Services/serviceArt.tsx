import type { ServiceId } from "@/content/home";
import styles from "./services.module.css";

// Tarot-card art for each service: one shared staging (violet glow from the centre, a slowly
// turning magic circle, light rays from above, stars) and the service's symbol drawn in glowing
// lime line work. Pure SVG, so it's crisp at any size and weighs nothing. The final art can be
// swapped for illustrations later without touching the card.

const SYMBOLS: Record<ServiceId, React.ReactNode> = {
  // The Seer: a crystal ball with a rising chart inside.
  performance: (
    <>
      <circle cx="100" cy="118" r="42" />
      <path d="M70 166h60l-8 16H78z" />
      <path d="M84 140v-8M96 140v-16M108 140v-24" />
      <path d="M78 128l16-12 12 6 18-22M116 100h8v8" />
    </>
  ),
  // The Herald: speech bubbles orbiting a glowing orb.
  social: (
    <>
      <ellipse cx="100" cy="122" rx="70" ry="26" className={styles.artFaint} />
      <circle cx="100" cy="122" r="18" />
      <path d="M52 78h32a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H66l-8 7v-7h-6a6 6 0 0 1-6-6V84a6 6 0 0 1 6-6z" />
      <path d="M118 150h30a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6h-6v7l-8-7h-16a6 6 0 0 1-6-6v-12a6 6 0 0 1 6-6z" />
      <path d="M138 70l4 8 8 1-6 6 2 8-8-4-8 4 2-8-6-6 8-1z" />
    </>
  ),
  // The Scribe: a quill over an open book.
  content: (
    <>
      <path d="M100 162c-20-12-42-12-56-6v-46c14-6 36-6 56 6z" />
      <path d="M100 162c20-12 42-12 56-6v-46c-14-6-36-6-56 6z" />
      <path d="M100 116v46" />
      <path d="M134 50c22 12 12 50-20 70l-6 6 4-10c-8-18 0-48 22-66z" />
      <path d="M134 50l-26 76" className={styles.artFaint} />
    </>
  ),
  // The Artificer: a pen-tool nib and a bezier curve with its anchors.
  design: (
    <>
      <path d="M100 58l22 42-14 38H92l-14-38z" />
      <path d="M100 106v32" />
      <circle cx="100" cy="106" r="5" />
      <path d="M44 176c30-50 72 50 112-10" />
      <path d="M44 176l22-30M156 166l-18-30" className={styles.artFaint} />
      <rect x="40" y="172" width="8" height="8" />
      <rect x="152" y="162" width="8" height="8" />
      <circle cx="66" cy="146" r="3" />
      <circle cx="138" cy="136" r="3" />
    </>
  ),
  // The Enchanter: a faceted crystal holding </>.
  development: (
    <>
      <path d="M100 56l32 40-12 66H80L68 96z" />
      <path d="M68 96h64M100 56L88 96l12 66 12-66z" className={styles.artFaint} />
      <path d="M90 116l-8 8 8 8M110 116l8 8-8 8M104 112l-8 24" />
    </>
  ),
  // The Pathfinder: a compass rose and a magnifying glass.
  seo: (
    <>
      <circle cx="100" cy="118" r="44" className={styles.artFaint} />
      <path d="M100 72l8 38 38 8-38 8-8 40-8-40-38-8 38-8z" />
      <circle cx="100" cy="118" r="5" />
      <circle cx="140" cy="158" r="14" />
      <path d="M150 168l14 14" />
    </>
  ),
};

const STARS = [
  [30, 40, 1.2], [168, 52, 1.6], [150, 24, 1], [44, 200, 1.4], [170, 196, 1.1], [24, 128, 1], [182, 120, 1.3], [96, 30, 0.9],
];

export function ServiceArt({ id }: { id: ServiceId }) {
  const k = `svc-${id}`;
  return (
    <svg viewBox="0 0 200 240" className={styles.art} aria-hidden="true">
      <defs>
        <radialGradient id={`${k}-light`} cx="50%" cy="48%" r="55%">
          <stop offset="0" style={{ stopColor: "var(--color-violet-glow)", stopOpacity: 0.55 }} />
          <stop offset="0.55" style={{ stopColor: "var(--color-purple)", stopOpacity: 0.18 }} />
          <stop offset="1" style={{ stopColor: "var(--color-purple)", stopOpacity: 0 }} />
        </radialGradient>
        <filter id={`${k}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect width="200" height="240" fill={`url(#${k}-light)`} className={styles.artLight} />
      {/* rays from above */}
      <g className={styles.artRays}>
        {[-40, -20, 0, 20, 40].map((a) => (
          <line key={a} x1="100" y1="-10" x2={100 + a * 2.6} y2="200" />
        ))}
      </g>
      {/* magic circle */}
      <g className={styles.artCircle}>
        <circle cx="100" cy="118" r="70" />
        <circle cx="100" cy="118" r="78" strokeDasharray="2 6" />
        {Array.from({ length: 24 }, (_, i) => (
          <line key={i} x1="100" y1="44" x2="100" y2={i % 3 ? 48 : 52} transform={`rotate(${i * 15} 100 118)`} />
        ))}
      </g>
      <g className={styles.artStars}>
        {STARS.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} style={{ animationDelay: `${-i * 0.6}s` }} />
        ))}
      </g>
      <g className={styles.artSymbol} filter={`url(#${k}-glow)`}>
        {SYMBOLS[id]}
      </g>
    </svg>
  );
}
