// Glowing ribbons of magic rising off the spellbook's pages, like the lines out of the writer-
// wizard's book in the hero: a few smooth calligraphic strokes (thick in the middle, tapering to
// hairlines) that grow upward in an S, curl at the tip, sway, and fade as new ones rise.
// Canvas 2D, redrawn from scratch every frame (no fading trails, so nothing ghosts behind).

type Rect = { x0: number; x1: number; y0: number; y1: number };
type Ribbon = {
  x: number;
  y: number; // base, on a page
  h: number;
  amp: number;
  waves: number;
  phase: number;
  sway: number;
  drift: number;
  curl: number;
  curlR: number;
  width: number;
  age: number;
  grow: number;
  hold: number;
  fade: number;
};

const LIME = [212, 225, 96];
const CORE = [246, 255, 196];
const PURPLE = [84, 77, 161]; // on a white page (tone 1)
const PURPLE_CORE = [125, 110, 230];
const mixRgb = (a: number[], b: number[], k: number) =>
  a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(", ");
const N = 64; // points along a ribbon's body
const C = 22; // points in its curl

export class Ribbons {
  private ctx: CanvasRenderingContext2D;
  private ribbons: Ribbon[] = [];
  private t = 0;
  private dpr = 1;
  private ro: ResizeObserver;
  private side = 0;
  /** 0 lime (on the dark), 1 purple (when the section's light is on). */
  tone = 0;
  /** The two pages, in CSS px within the canvas: ribbons rise from anywhere on them. */
  pages: [Rect, Rect] = [
    { x0: 0, x1: 0, y0: 0, y1: 0 },
    { x0: 0, x1: 0, y0: 0, y1: 0 },
  ];

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
  }

  private resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.canvas.clientWidth * this.dpr);
    this.canvas.height = Math.round(this.canvas.clientHeight * this.dpr);
  }

  /** A new ribbon from a page (alternating sides unless told which). */
  spawn(page?: 0 | 1) {
    const p = this.pages[page ?? (this.side = 1 - this.side)];
    if (p.x1 <= p.x0) return;
    const scale = (p.x1 - p.x0) / 150; // ribbons scale with the book
    this.ribbons.push({
      x: p.x0 + Math.random() * (p.x1 - p.x0),
      y: p.y0 + Math.random() * (p.y1 - p.y0),
      h: (190 + Math.random() * 140) * scale, // most of it rises clear of the book
      amp: (24 + Math.random() * 30) * scale,
      waves: 1.5 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      sway: 0.5 + Math.random() * 0.6,
      drift: (Math.random() - 0.5) * 50 * scale,
      curl: Math.random() < 0.5 ? -1 : 1,
      curlR: (11 + Math.random() * 10) * scale,
      width: (2.4 + Math.random() * 1.4) * Math.min(1.2, scale),
      age: 0,
      grow: 1.5 + Math.random() * 0.6,
      hold: 2.2 + Math.random() * 2,
      fade: 1.2,
    });
  }

  /** The ribbon's centre line at time t: an S rising from the base, then a curl. */
  private path(r: Ribbon, t: number) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const ease = u * u * (3 - 2 * u); // still at the base, freer higher up
      const x =
        r.x +
        Math.sin(u * r.waves * Math.PI + r.phase + t * r.sway) * r.amp * ease +
        r.drift * u * u;
      pts.push([x, r.y - u * r.h]);
    }
    // The curl: an arc turning off the tip's direction, tightening as it goes.
    const [ax, ay] = pts[N - 1],
      [bx, by] = pts[N];
    let dx = bx - ax,
      dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const nx = -dy * r.curl,
      ny = dx * r.curl; // towards the curl's centre
    const cx = bx + nx * r.curlR,
      cy = by + ny * r.curlR;
    const a0 = Math.atan2(by - cy, bx - cx);
    for (let j = 1; j <= C; j++) {
      const k = j / C;
      const a = a0 + r.curl * k * Math.PI * 1.55;
      const rad = r.curlR * (1 - k * 0.55);
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    return pts;
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const { ctx, dpr } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const LIME_C = mixRgb(LIME, PURPLE, this.tone),
      CORE_C = mixRgb(CORE, PURPLE_CORE, this.tone);

    if (this.ribbons.length < 4 && Math.random() < dt * 1.6) this.spawn();

    for (let i = this.ribbons.length - 1; i >= 0; i--) {
      const r = this.ribbons[i];
      r.age += dt;
      const life = r.grow + r.hold + r.fade;
      if (r.age > life) {
        this.ribbons.splice(i, 1);
        continue;
      }
      const shown = Math.min(1, r.age / r.grow); // grows upward, then stays
      const alpha =
        r.age > r.grow + r.hold
          ? 1 - (r.age - r.grow - r.hold) / r.fade
          : Math.min(1, r.age / 0.4);
      const pts = this.path(r, this.t);
      const count = Math.max(2, Math.round(pts.length * shown));
      const body = pts.slice(0, count);

      // Width along the stroke: a calligraphic swell, hairline at both ends.
      const widthAt = (k: number) =>
        r.width *
        (0.18 + 0.82 * Math.pow(Math.sin(Math.PI * Math.min(1, k)), 0.7));

      // 1. soft glow around it
      ctx.strokeStyle = `rgba(${LIME_C}, ${0.12 * alpha})`;
      ctx.lineWidth = r.width * 4;
      ctx.beginPath();
      body.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();

      // 2. the ribbon itself, as a filled strip of varying width
      const left: [number, number][] = [],
        right: [number, number][] = [];
      body.forEach(([x, y], k) => {
        const [px, py] = body[Math.max(0, k - 1)],
          [qx, qy] = body[Math.min(body.length - 1, k + 1)];
        let tx = qx - px,
          ty = qy - py;
        const l = Math.hypot(tx, ty) || 1;
        tx /= l;
        ty /= l;
        const w = widthAt(k / (pts.length - 1)) / 2;
        left.push([x - ty * w, y + tx * w]);
        right.push([x + ty * w, y - tx * w]);
      });
      ctx.fillStyle = `rgba(${LIME_C}, ${0.88 * alpha})`;
      ctx.beginPath();
      left.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      for (let k = right.length - 1; k >= 0; k--)
        ctx.lineTo(right[k][0], right[k][1]);
      ctx.closePath();
      ctx.fill();

      // 3. a bright core line
      ctx.strokeStyle = `rgba(${CORE_C}, ${0.75 * alpha})`;
      ctx.lineWidth = Math.max(0.6, r.width * 0.25);
      ctx.beginPath();
      body.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();

      // a spark at the growing tip
      if (shown < 1) {
        const [x, y] = body[body.length - 1];
        ctx.fillStyle = `rgba(${CORE_C}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, r.width * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  clear() {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ribbons = [];
  }

  destroy() {
    this.ro.disconnect();
    this.ribbons = [];
  }
}
