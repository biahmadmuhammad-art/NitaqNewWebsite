// Wizard-powder word swap for the hero headline (Canvas 2D, runs only during a swap).
//
// The outgoing word is rasterised and every few pixels of its glyphs become a grain of powder;
// the grains sweep off in reading order, lift and swirl, turning violet and lime while soft
// smoke puffs bloom around them. The incoming word's grains start inside that cloud and settle
// onto their letters; then the real DOM text fades in and the canvas clears. Arabic works too:
// the text is drawn with the page font and direction, so letters stay joined.

const VIOLET: [number, number, number] = [165, 148, 255]; // --color-violet-glow
const LIME: [number, number, number] = [212, 225, 96]; // --color-lime
const PAPER = "#ffffff";

type Grain = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hx: number;
  hy: number; // home (the glyph pixel)
  sx: number;
  sy: number; // start (incoming grains)
  delay: number;
  seed: number;
  smoke: 0 | 1;
};
type Puff = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r0: number;
  r1: number;
  t0: number;
  life: number;
  smoke: 0 | 1;
};

const OUT_LIFE = 0.95; // seconds a grain takes to blow away
const IN_TIME = 0.85; // seconds a grain takes to settle
const SWEEP = 0.35; // spread of start times across the word
const IN_START = 0.28;
export const SWAP_DURATION = 1.7;
const REVEAL_AT = 1.3; // DOM text fades in here

function sprite(rgb: [number, number, number]) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(${rgb.join(",")},0.75)`);
  grad.addColorStop(0.35, `rgba(${rgb.join(",")},0.32)`);
  grad.addColorStop(1, `rgba(${rgb.join(",")},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return c;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

export class SmokeText {
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private out: Grain[] = [];
  private inn: Grain[] = [];
  private puffs: Puff[] = [];
  private t = 0;
  private running = false;
  private sprites = [sprite(VIOLET), sprite(LIME)];
  private onReveal: (() => void) | null = null;
  private revealed = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private maxGrains: number,
  ) {
    this.ctx = canvas.getContext("2d")!;
  }

  get busy() {
    return this.running;
  }

  /** Swap `from` (null for the first word) to `to`. `onHide`/`onReveal` flip the DOM words. */
  swap(
    from: HTMLElement | null,
    to: HTMLElement,
    rtl: boolean,
    onHide: () => void,
    onReveal: () => void,
  ) {
    this.fit();
    const box = this.canvas.getBoundingClientRect();
    this.out = from ? this.sample(from, box, rtl) : [];
    this.inn = this.sample(to, box, rtl);
    const target = this.textRect(to, box);

    // Outgoing grains blow away from where they sit.
    for (const g of this.out) {
      g.x = g.hx;
      g.y = g.hy;
      g.vx = (Math.random() - 0.5) * 40;
      g.vy = -20 - Math.random() * 60;
    }
    // Incoming grains start in the cloud above and around the word.
    for (const g of this.inn) {
      g.sx = g.hx + (Math.random() - 0.5) * target.w * 0.5;
      g.sy = g.hy - target.h * (0.3 + Math.random() * 0.9);
      g.x = g.sx;
      g.y = g.sy;
    }
    // Smoke puffs over the word area.
    const src = from ? this.textRect(from, box) : target;
    const area = {
      x: Math.min(src.x, target.x),
      w: Math.max(src.w, target.w),
      y: src.y,
      h: src.h,
    };
    this.puffs = Array.from({ length: 18 }, (_, k) => ({
      x: area.x + Math.random() * area.w,
      y: area.y + area.h * (0.2 + Math.random() * 0.7),
      vx: (Math.random() - 0.5) * 30,
      vy: -25 - Math.random() * 45,
      r0: area.h * (0.25 + Math.random() * 0.2),
      r1: area.h * (0.9 + Math.random() * 0.8),
      t0: Math.random() * 0.5,
      life: 1 + Math.random() * 0.5,
      smoke: (k % 2) as 0 | 1,
    }));

    this.t = 0;
    this.revealed = false;
    this.onReveal = onReveal;
    onHide();
    this.running = true;
  }

  /** Advance and draw; call every frame while `busy`. */
  step(dt: number) {
    if (!this.running) return;
    this.t += Math.min(dt, 0.05);
    const t = this.t;
    const { ctx, dpr } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Smoke puffs, soft. "screen" rather than "lighter": overlapping puffs keep their violet and
    // lime instead of burning out to white.
    ctx.globalCompositeOperation = "screen";
    for (const p of this.puffs) {
      const life = (t - p.t0) / p.life;
      if (life <= 0 || life >= 1) continue;
      p.x += (p.vx + Math.sin(p.y * 0.02 + t * 2) * 25) * dt;
      p.y += p.vy * dt;
      const r = p.r0 + (p.r1 - p.r0) * easeOut(life);
      ctx.globalAlpha = Math.sin(Math.PI * life) * 0.5;
      ctx.drawImage(this.sprites[p.smoke], p.x - r, p.y - r, r * 2, r * 2);
    }

    // Outgoing powder: white while intact, then swirling violet / lime, growing and fading.
    ctx.globalCompositeOperation = "source-over";
    for (const g of this.out) {
      const life = (t - g.delay) / OUT_LIFE;
      if (life >= 1) continue;
      let size = 1.6;
      if (life > 0) {
        const swirlX = Math.sin(g.y * 0.03 + t * 3 + g.seed) * 90;
        const swirlY = Math.cos(g.x * 0.025 + t * 2.4 + g.seed) * 50 - 120;
        g.vx += swirlX * dt;
        g.vy += swirlY * dt;
        g.vx *= 0.97;
        g.vy *= 0.97;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        size = 1.6 + life * 2.2;
      }
      const smoky = life > 0.12;
      ctx.globalAlpha = life > 0 ? (1 - life) * (smoky ? 0.9 : 1) : 1;
      ctx.fillStyle = smoky ? rgb(g.smoke ? LIME : VIOLET) : PAPER;
      ctx.fillRect(g.x, g.y, size, size);
    }

    // Incoming powder: gathers from the cloud onto the glyphs, coloured until it lands.
    const fadeIn = clamp01((t - REVEAL_AT - 0.05) / 0.3);
    for (const g of this.inn) {
      const p = clamp01((t - IN_START - g.delay) / IN_TIME);
      if (p <= 0) continue;
      const e = easeOut(p);
      const wobble = (1 - e) * 14;
      g.x = g.sx + (g.hx - g.sx) * e + Math.sin(t * 6 + g.seed) * wobble;
      g.y = g.sy + (g.hy - g.sy) * e + Math.cos(t * 5 + g.seed) * wobble;
      ctx.globalAlpha = Math.min(1, p * 3) * (1 - fadeIn);
      ctx.globalCompositeOperation = e > 0.8 ? "source-over" : "lighter";
      ctx.fillStyle = e > 0.8 ? PAPER : rgb(g.smoke ? LIME : VIOLET);
      ctx.fillRect(g.x, g.y, 1.6 + (1 - e) * 1.5, 1.6 + (1 - e) * 1.5);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    if (!this.revealed && t >= REVEAL_AT) {
      this.revealed = true;
      this.onReveal?.();
    }
    if (t >= SWAP_DURATION) {
      this.running = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  private fit() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(this.canvas.clientWidth * this.dpr);
    const h = Math.round(this.canvas.clientHeight * this.dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  /** The glyphs' own box (not the grid cell), relative to the canvas, in CSS px. */
  private textRect(el: HTMLElement, box: DOMRect) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    return {
      x: r.left - box.left,
      y: r.top - box.top,
      w: r.width,
      h: r.height,
    };
  }

  /** Draw the word off-screen with the page's font and turn its ink into grains. */
  private sample(el: HTMLElement, box: DOMRect, rtl: boolean): Grain[] {
    const cs = getComputedStyle(el);
    const rect = this.textRect(el, box);
    const s = 2; // offscreen scale, for clean glyph edges
    const pad = 8;
    const off = document.createElement("canvas");
    off.width = Math.ceil((rect.w + pad * 2) * s);
    off.height = Math.ceil((rect.h + pad * 2) * s);
    const g = off.getContext("2d", { willReadFrequently: true })!;
    g.scale(s, s);
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ("letterSpacing" in g)
      (
        g as CanvasRenderingContext2D & { letterSpacing: string }
      ).letterSpacing = cs.letterSpacing;
    g.direction = rtl ? "rtl" : "ltr";
    g.textAlign = rtl ? "right" : "left";
    g.textBaseline = "alphabetic";
    const m = g.measureText(el.textContent ?? "");
    // CSS centres the font's content area (ascent + descent) in the line box; match that.
    const y =
      pad +
      (rect.h - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 +
      m.fontBoundingBoxAscent;
    g.fillStyle = "#fff";
    g.fillText(el.textContent ?? "", rtl ? pad + rect.w : pad, y);

    const data = g.getImageData(0, 0, off.width, off.height).data;
    // Pick a sampling step that keeps the grain count under budget.
    let inked = 0;
    for (let i = 3; i < data.length; i += 16) if (data[i] > 128) inked++;
    inked *= 4;
    const stepPx = Math.max(2, Math.ceil(Math.sqrt(inked / this.maxGrains)));

    const grains: Grain[] = [];
    for (let py = 0; py < off.height; py += stepPx) {
      for (let px = 0; px < off.width; px += stepPx) {
        if (data[(py * off.width + px) * 4 + 3] <= 128) continue;
        const hx = rect.x - pad + px / s;
        const hy = rect.y - pad + py / s;
        const along = clamp01((hx - rect.x) / Math.max(rect.w, 1));
        grains.push({
          x: hx,
          y: hy,
          vx: 0,
          vy: 0,
          hx,
          hy,
          sx: hx,
          sy: hy,
          delay: (rtl ? 1 - along : along) * SWEEP + Math.random() * 0.06,
          seed: Math.random() * 10,
          smoke: Math.random() < 0.5 ? 0 : 1,
        });
      }
    }
    return grains;
  }
}

const cache = new Map<string, string>();
function rgb(c: [number, number, number]) {
  const k = c.join(",");
  let v = cache.get(k);
  if (!v) cache.set(k, (v = `rgb(${k})`));
  return v;
}
