// A potion flask made of glowing dust (canvas 2D), the magic formula brewing. `progress` (0–1)
// gathers the dust from where it's scattered into a round-bottomed flask with a long neck; the
// flask turns slowly, lime liquid swirls inside it and bubbles rise up the neck and burst into
// sparks at the lip. stir() makes it boil for a moment. Additive blending, depth-lit points.

type P = {
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  sx: number;
  sy: number;
  sz: number;
  size: number;
  kind: 0 | 1 | 2;
  delay: number;
};
type Bubble = { a: number; r: number; y: number; v: number; size: number };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class PotionFlask {
  progress = 0;
  private ctx: CanvasRenderingContext2D;
  private pts: P[] = [];
  private bubbles: Bubble[] = [];
  private t = 0;
  private spin = 0;
  private excite = 0;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private ro: ResizeObserver;

  constructor(
    private canvas: HTMLCanvasElement,
    density = 1,
  ) {
    this.ctx = canvas.getContext("2d")!;
    const scatter = (): [number, number, number] => {
      const far = rnd(2.4, 4.6),
        a = rnd(0, Math.PI * 2),
        b = Math.acos(rnd(-1, 1));
      return [
        Math.sin(b) * Math.cos(a) * far,
        Math.cos(b) * far,
        Math.sin(b) * Math.sin(a) * far,
      ];
    };
    // (nx, nz): the glass's outward normal across the turn, so its silhouette can catch the light
    const add = (
      x: number,
      y: number,
      z: number,
      kind: 0 | 1 | 2,
      size: number,
    ) => {
      const [sx, sy, sz] = scatter();
      const n = Math.hypot(x, z) || 1;
      this.pts.push({
        x,
        y,
        z,
        nx: x / n,
        nz: z / n,
        sx,
        sy,
        sz,
        size,
        kind,
        delay: Math.random(),
      });
    };
    // the glass: a sphere (the body) …
    const body = Math.round(1300 * density),
      golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < body; i++) {
      const y = 1 - (i / (body - 1)) * 2,
        r = Math.sqrt(1 - y * y),
        a = i * golden;
      if (y > 0.93) continue; // the opening into the neck
      add(Math.cos(a) * r, y * -1 + 0.35, Math.sin(a) * r, 0, rnd(0.6, 1.3));
    }
    // … a neck (a cylinder up from the body's top) and a lip at its mouth
    for (let i = 0; i < Math.round(420 * density); i++) {
      const a = rnd(0, Math.PI * 2),
        y = rnd(-1.6, -0.6);
      add(Math.cos(a) * 0.3, y, Math.sin(a) * 0.3, 0, rnd(0.6, 1.2));
    }
    for (let i = 0; i < Math.round(90 * density); i++) {
      const a = (i / 90) * Math.PI * 2;
      add(
        Math.cos(a) * 0.4,
        -1.62 + rnd(-0.03, 0.03),
        Math.sin(a) * 0.4,
        0,
        rnd(0.9, 1.5),
      );
    }
    // the liquid: points filling the body's lower half
    for (let i = 0; i < Math.round(650 * density); i++) {
      let x, y, z;
      do {
        x = rnd(-1, 1);
        y = rnd(-1, 1);
        z = rnd(-1, 1);
      } while (x * x + y * y + z * z > 0.86 || y < -0.05);
      add(x, y + 0.35, z, 1, rnd(0.6, 1.6));
    }
    for (let i = 0; i < 26; i++) this.bubbles.push(this.newBubble(true));
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
  }

  private newBubble(anywhere = false): Bubble {
    return {
      a: rnd(0, Math.PI * 2),
      r: rnd(0, 0.5),
      y: anywhere ? rnd(-1.7, 0.9) : rnd(0.4, 0.9),
      v: rnd(0.35, 0.8),
      size: rnd(1, 2.4),
    };
  }

  private resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  /** A wish was made: the potion boils for a moment. */
  stir() {
    this.excite = 1;
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.excite = Math.max(0, this.excite - dt * 0.7);
    this.spin += dt * (0.22 + this.excite * 0.6);
    const { ctx, dpr, w, h } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    const R = Math.min(w * 0.22, h * 0.26);
    const cx = w / 2,
      cy = h * 0.5;
    const ease = (x: number) =>
      1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    const cs = Math.cos(this.spin),
      sn = Math.sin(this.spin);
    const tilt = 0.18;
    const project = (x: number, y: number, z: number) => {
      [x, z] = [x * cs - z * sn, x * sn + z * cs];
      const yy = y * Math.cos(tilt) - z * Math.sin(tilt),
        zz = y * Math.sin(tilt) + z * Math.cos(tilt);
      const p = 3 / Math.max(1, 3 - zz * 0.7);
      return {
        px: cx + x * R * p,
        py: cy + yy * R * p,
        depth: Math.min(1, Math.max(0, (zz + 1.4) / 2.8)),
        p,
      };
    };

    // the glow in the liquid's heart
    const formed = ease((this.progress - 0.3) / 0.5);
    if (formed > 0) {
      const o = project(0, 0.45, 0);
      const g = ctx.createRadialGradient(o.px, o.py, 0, o.px, o.py, R * 1.1);
      g.addColorStop(
        0,
        `rgba(212,225,96,${(0.26 + this.excite * 0.3) * formed})`,
      );
      g.addColorStop(0.5, `rgba(140,110,240,${0.14 * formed})`);
      g.addColorStop(1, "rgba(84,77,161,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.px, o.py, R * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    const swirl = this.t * (0.8 + this.excite * 3);
    for (const q of this.pts) {
      const k = ease((this.progress - q.delay * 0.45) / 0.55);
      let x = q.x,
        y = q.y,
        z = q.z;
      if (q.kind === 1) {
        // the liquid turns inside the glass, and heaves when it boils
        const a = swirl * (1.2 - y * 0.4);
        [x, z] = [
          x * Math.cos(a) - z * Math.sin(a),
          x * Math.sin(a) + z * Math.cos(a),
        ];
        y += Math.sin(this.t * 3 + x * 4) * 0.03 * (1 + this.excite * 3);
      }
      x = q.sx + (x - q.sx) * k;
      y = q.sy + (y - q.sy) * k;
      z = q.sz + (z - q.sz) * k;
      const o = project(x, y, z);
      // glass is brightest where it turns away from us (the outline), like light along a curved edge
      const rim =
        q.kind === 0 ? Math.pow(1 - Math.abs(q.nx * sn + q.nz * cs), 4) * k : 0;
      const a = Math.min(
        1,
        (q.kind === 1
          ? 0.3 + o.depth * 0.6
          : 0.12 + o.depth * 0.35 + rim * 0.75) *
          (0.3 + 0.7 * k),
      );
      ctx.fillStyle =
        q.kind === 1
          ? `rgba(212,225,96,${a})`
          : `rgba(${(200 + rim * 40) | 0},${(190 + rim * 50) | 0},255,${a})`;
      ctx.beginPath();
      ctx.arc(
        o.px,
        o.py,
        Math.max(0.2, q.size * (0.55 + o.depth * 0.8) * o.p),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // bubbles rising through the liquid, up the neck, bursting at the lip
    if (formed > 0.2)
      for (const b of this.bubbles) {
        b.y -= b.v * dt * (1 + this.excite * 2.5);
        const inNeck = b.y < -0.55;
        const r = inNeck ? Math.min(b.r, 0.22) : b.r;
        if (b.y < -1.95) Object.assign(b, this.newBubble());
        const o = project(
          Math.cos(b.a + this.t) * r,
          b.y,
          Math.sin(b.a + this.t) * r,
        );
        const past = b.y < -1.6 ? 1 - (-1.6 - b.y) / 0.35 : 1; // fade as it leaves the lip
        ctx.fillStyle = `rgba(244,255,176,${0.75 * formed * Math.max(0, past)})`;
        ctx.beginPath();
        ctx.arc(o.px, o.py, b.size * o.p, 0, Math.PI * 2);
        ctx.fill();
      }
  }

  destroy() {
    this.ro.disconnect();
  }
}
