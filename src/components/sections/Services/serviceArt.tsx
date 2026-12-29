import type { ServiceId } from "@/content/home";
import styles from "./services.module.css";

// Tarot-card art. The symbol itself is a 3D render (public/services, scripts/render-service-icons.mjs);
// ServiceBackdrop is the staging behind it (violet light, rays, a turning magic circle, stars).
// ServiceSuit: the small mark used in the four corner indices, like a playing card's suit.

// Corner suits (24×24): one simple mark per service.
const SUITS: Record<ServiceId, React.ReactNode> = {
  development: <path d="M12 3l6 7-6 11-6-11z" />,
  seo: <path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z" />,
  video: <path d="M7 4l13 8-13 8z" />,
  design: <circle cx="12" cy="12" r="7" />,
  performance: <path d="M12 4l9 16H3z" />,
  social: (
    <>
      <circle cx="7.5" cy="12" r="4.5" />
      <circle cx="16.5" cy="12" r="4.5" />
    </>
  ),
  content: <path d="M15 3a9 9 0 1 0 6 15A7 7 0 0 1 15 3z" />,
};

const STARS = [
  [30, 40, 1.2],
  [168, 52, 1.6],
  [150, 24, 1],
  [44, 200, 1.4],
  [170, 196, 1.1],
  [24, 128, 1],
  [182, 120, 1.3],
  [96, 30, 0.9],
];

export function ServiceBackdrop({ id }: { id: ServiceId }) {
  const k = `svc-${id}`;
  return (
    <svg
      viewBox="0 0 200 240"
      className={styles.backdrop}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id={`${k}-light`} cx="50%" cy="48%" r="55%">
          <stop
            offset="0"
            style={{ stopColor: "var(--color-violet-glow)", stopOpacity: 0.55 }}
          />
          <stop
            offset="0.55"
            style={{ stopColor: "var(--color-purple)", stopOpacity: 0.18 }}
          />
          <stop
            offset="1"
            style={{ stopColor: "var(--color-purple)", stopOpacity: 0 }}
          />
        </radialGradient>
      </defs>
      <rect
        width="200"
        height="240"
        fill={`url(#${k}-light)`}
        className={styles.artLight}
      />
      <g className={styles.artRays}>
        {[-40, -20, 0, 20, 40].map((a) => (
          <line key={a} x1="100" y1="-10" x2={100 + a * 2.6} y2="200" />
        ))}
      </g>
      <g className={styles.artCircle}>
        <circle cx="100" cy="118" r="70" />
        <circle cx="100" cy="118" r="78" strokeDasharray="2 6" />
        {Array.from({ length: 24 }, (_, i) => (
          <line
            key={i}
            x1="100"
            y1="44"
            x2="100"
            y2={i % 3 ? 48 : 52}
            transform={`rotate(${i * 15} 100 118)`}
          />
        ))}
      </g>
      <g className={styles.artStars}>
        {STARS.map(([x, y, r], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={r}
            style={{ animationDelay: `${-i * 0.6}s` }}
          />
        ))}
      </g>
    </svg>
  );
}

export function ServiceSuit({ id }: { id: ServiceId }) {
  return (
    <svg viewBox="0 0 24 24" className={styles.suit} aria-hidden="true">
      {SUITS[id]}
    </svg>
  );
}
