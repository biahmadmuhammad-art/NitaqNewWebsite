import styles from "./hero.module.css";

// Background magic: the three wizards' embroidery motifs (code symbols, handwriting strokes,
// bezier curves with anchors, grids) plus faceted gems, glowing in and out on their own rhythms.
// Pure SVG + CSS: no JS, nothing for crawlers.
//
// Placement: an even jittered grid (one item per cell, so nothing clumps), minus the cells that
// fall under the marquee bands, the header, the centre figure or the headline. The bands sit at a
// different height/angle per screen shape, so each shape gets its own computed set.

type Kind =
  | "code"
  | "script"
  | "bezier"
  | "grid"
  | "gemDiamond"
  | "gemHex"
  | "gemEmerald"
  | "gemTrillion";
type Rect = [x0: number, y0: number, x1: number, y1: number]; // percent of the hero

type Layout = {
  w: number; // reference viewport, px
  h: number;
  mqTop: number; // marquee crossing, % of height (matches --mq-top)
  band: number; // marquee thickness, px
  cols: number;
  rows: number;
  avoid: Rect[];
  sparse?: Rect; // keep only a few items here
  seed: number;
};

const LAYOUTS = {
  desktop: {
    w: 1440,
    h: 900,
    mqTop: 46,
    band: 54,
    cols: 9,
    rows: 6,
    seed: 7,
    avoid: [
      [0, 0, 100, 13],
      [0, 0, 24, 20],
      [36, 8, 64, 100],
      [0, 66, 50, 100],
      [88, 74, 100, 100],
    ],
    sparse: [64, 10, 100, 40],
  },
  tablet: {
    w: 768,
    h: 1024,
    mqTop: 40,
    band: 46,
    cols: 6,
    rows: 7,
    seed: 11,
    avoid: [
      [0, 0, 100, 10],
      [0, 0, 30, 14],
      [28, 22, 72, 100],
      [0, 70, 60, 100],
    ],
    sparse: [66, 10, 100, 34],
  },
  phone: {
    w: 412,
    h: 915,
    mqTop: 46,
    band: 40,
    cols: 5,
    rows: 9,
    seed: 5,
    avoid: [
      [0, 0, 100, 10],
      [16, 10, 84, 100],
      [0, 74, 100, 100],
    ],
    sparse: [0, 10, 100, 26],
  },
} satisfies Record<string, Layout>;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KINDS: Kind[] = [
  "code",
  "script",
  "bezier",
  "grid",
  "gemDiamond",
  "gemHex",
  "gemEmerald",
  "gemTrillion",
];
const CODE = ["</>", "{ }", "[ ]", "=>", "#", "01", "&&", "//"];
const TILT = Math.tan((7 * Math.PI) / 180);

function place(l: Layout) {
  const r = rng(l.seed);
  const inside = (x: number, y: number, [x0, y0, x1, y1]: Rect) =>
    x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const items = [];
  for (let row = 0; row < l.rows; row++) {
    for (let col = 0; col < l.cols; col++) {
      const x = ((col + 0.2 + r() * 0.6) / l.cols) * 100;
      const y = ((row + 0.2 + r() * 0.6) / l.rows) * 100;
      const kind = KINDS[Math.floor(r() * KINDS.length)];
      const size = kind.startsWith("gem") ? 16 + r() * 18 : 22 + r() * 22;
      if (l.avoid.some((a) => inside(x, y, a))) continue;
      if (l.sparse && inside(x, y, l.sparse) && r() < 0.6) continue;
      // Clear of both marquee bands (±7° lines through the crossing), item size included.
      const px = (x / 100) * l.w - l.w / 2;
      const py = (y / 100) * l.h - (l.mqTop / 100) * l.h;
      const clearance = l.band / 2 + size + 14;
      if (
        Math.abs(py - TILT * px) < clearance ||
        Math.abs(py + TILT * px) < clearance
      )
        continue;
      items.push({
        kind,
        x,
        y,
        size,
        dur: 3 + r() * 4,
        delay: -r() * 7,
        rot: (r() - 0.5) * 40,
        code: CODE[Math.floor(r() * CODE.length)],
      });
    }
  }
  return items;
}

const SETS = {
  desktop: place(LAYOUTS.desktop),
  tablet: place(LAYOUTS.tablet),
  phone: place(LAYOUTS.phone),
};

function Glyph({ kind, code }: { kind: Kind; code: string }) {
  switch (kind) {
    case "code":
      return (
        <text
          x="20"
          y="21"
          textAnchor="middle"
          dominantBaseline="central"
          className={styles.ornCode}
        >
          {code}
        </text>
      );
    case "script":
      return (
        <path
          className={styles.ornLine}
          d="M4 26c5-10 8-14 11-9s-2 11 3 9 5-14 9-12 1 10 5 9 4-6 5-7"
        />
      );
    case "bezier":
      return (
        <>
          <path className={styles.ornLine} d="M5 32C10 8 30 8 35 32" />
          <path className={styles.ornFaint} d="M5 32L12 10M35 32L28 10" />
          <rect
            className={styles.ornAnchor}
            x="3"
            y="30"
            width="4"
            height="4"
          />
          <rect
            className={styles.ornAnchor}
            x="33"
            y="30"
            width="4"
            height="4"
          />
          <circle className={styles.ornAnchor} cx="12" cy="10" r="1.8" />
          <circle className={styles.ornAnchor} cx="28" cy="10" r="1.8" />
        </>
      );
    case "grid":
      return (
        <path
          className={styles.ornLine}
          d="M8 8h24v24H8zM16 8v24M24 8v24M8 16h24M8 24h24"
        />
      );
    case "gemDiamond":
      return (
        <Gem
          outline="M20 4 34 16 20 36 6 16Z"
          facets="M6 16h28M13 16l7-12 7 12M13 16l7 20 7-20"
        />
      );
    case "gemHex":
      return (
        <Gem
          outline="M20 4 33 12v16l-13 8-13-8V12Z"
          facets="M7 12l13 8 13-8M20 20v16M13 8l7 4 7-4"
        />
      );
    case "gemEmerald":
      return (
        <Gem
          outline="M13 5h14l7 7v16l-7 7H13l-7-7V12Z"
          facets="M11 11h18v18H11zM6 12l5-1M34 12l-5-1M6 28l5 1M34 28l-5 1"
        />
      );
    case "gemTrillion":
      return (
        <Gem outline="M20 5 35 33H5Z" facets="M20 5v28M5 33l15-10 15 10" />
      );
  }
}

function Gem({ outline, facets }: { outline: string; facets: string }) {
  return (
    <>
      <circle cx="20" cy="20" r="19" className={styles.gemHalo} />
      <path d={outline} className={styles.gemBody} />
      <path d={facets} className={styles.gemFacet} />
      <path d="M15 11l3-3" className={styles.gemGlint} />
    </>
  );
}

const SET_CLASS = {
  desktop: styles.ornSetDesktop,
  tablet: styles.ornSetTablet,
  phone: styles.ornSetPhone,
};

export function HeroOrnaments() {
  return (
    <div className={styles.ornaments} aria-hidden="true">
      <svg width="0" height="0" className={styles.ornDefs}>
        <defs>
          <linearGradient id="nitaq-gem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "var(--color-lime)" }} />
            <stop offset="1" style={{ stopColor: "var(--color-purple)" }} />
          </linearGradient>
          <radialGradient id="nitaq-halo">
            <stop
              offset="0"
              style={{ stopColor: "var(--color-lime)", stopOpacity: 0.45 }}
            />
            <stop
              offset="1"
              style={{ stopColor: "var(--color-lime)", stopOpacity: 0 }}
            />
          </radialGradient>
        </defs>
      </svg>
      {(Object.keys(SETS) as (keyof typeof SETS)[]).map((set) => (
        <div key={set} className={`${styles.ornSet} ${SET_CLASS[set]}`}>
          {SETS[set].map((it, i) => (
            <svg
              key={i}
              viewBox="0 0 40 40"
              className={`${styles.orn} ${it.kind.startsWith("gem") ? styles.ornGem : ""}`}
              style={
                {
                  "--x": `${it.x}%`,
                  "--y": `${it.y}%`,
                  "--s": `${it.size}px`,
                  "--d": `${it.dur}s`,
                  "--delay": `${it.delay}s`,
                  "--r": `${it.rot}deg`,
                } as React.CSSProperties
              }
            >
              <Glyph kind={it.kind} code={it.code} />
            </svg>
          ))}
        </div>
      ))}
    </div>
  );
}
