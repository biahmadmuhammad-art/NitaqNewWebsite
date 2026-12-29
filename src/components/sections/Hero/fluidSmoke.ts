// Real smoke for the headline swap: a small GPU fluid simulation (stable fluids — advection,
// vorticity confinement, pressure projection, buoyancy), only running while a word changes.
//
// One smoke, one moment: the outgoing word is rasterised into a mask and poured into the
// simulation as violet/lime dye with an upward kick (a lighter charge is poured where the next
// word will be, so the cloud covers both). As that single cloud rises, the incoming word builds up
// beneath it from the bottom: at the rising edge its letters are still smoke — violet/lime,
// wavering — and they turn solid white as the smoke lifts off them. It's drawn in the display pass
// at its exact position, never advected, so it can't drift. Then the real DOM text takes over
// (onReveal) and the smoke thins away.
//
// Text is placed by the font's own metrics (fontBoundingBox), the way CSS lays out a line box, so
// the canvas letters sit exactly where the DOM letters are.
//
// Throws on construction if the device can't run it well (no WebGL, no renderable/filterable
// half-float textures, or a software renderer) — the caller then falls back to smokeText.ts.

const VERT = `
precision highp float;
attribute vec2 aPos;
uniform vec2 texelSize;
varying vec2 vUv, vL, vR, vT, vB;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}`;

const FRAG = {
  // Pour the word mask in as coloured dye (violet ↔ lime by smooth noise, brighter at the core).
  injectDye: `precision highp float; varying vec2 vUv;
    uniform sampler2D uTarget, uMask; uniform vec3 uA, uB;
    uniform float uSeed, uAmount, uWhite, uWisp, uTime, uProgress; ${NOISE}
    void main() {
      float m = texture2D(uMask, vUv).a;
      float n = smoothstep(0.25, 0.75, noise(vUv * vec2(5.0, 2.0) + uSeed));
      vec3 c = mix(mix(uA, uB, n), vec3(1.0), uWhite);
      // Forming mode: only where rising noise clears a falling threshold, so the letters fill in
      // wisp by wisp until they're whole.
      float q = noise(vUv * vec2(10.0, 4.0) + vec2(0.0, -uTime * 1.4) + uSeed);
      float w = mix(1.0, smoothstep(0.75 - uProgress, 1.0 - 0.8 * uProgress, q), uWisp);
      gl_FragColor = texture2D(uTarget, vUv) + vec4(c * m * w * uAmount, 0.0);
    }`,
  // Kick the fluid where the word was: mostly up, with noisy sideways swirl.
  injectVel: `precision highp float; varying vec2 vUv;
    uniform sampler2D uTarget, uMask; uniform float uSeed, uUp, uSide; ${NOISE}
    void main() {
      float m = texture2D(uMask, vUv).a;
      vec2 v = vec2((noise(vUv * 7.0 + uSeed) - 0.5) * uSide, uUp * (0.6 + noise(vUv * 4.0 - uSeed)));
      gl_FragColor = vec4(texture2D(uTarget, vUv).xy + v * m, 0.0, 1.0);
    }`,
  buoyancy: `precision highp float; varying vec2 vUv;
    uniform sampler2D uVelocity, uDye; uniform float uLift, dt;
    void main() {
      vec3 d = texture2D(uDye, vUv).rgb;
      vec2 v = texture2D(uVelocity, vUv).xy;
      gl_FragColor = vec4(v + vec2(0.0, uLift * dt * (d.r + d.g + d.b)), 0.0, 1.0);
    }`,
  advection: `precision highp float; varying vec2 vUv;
    uniform sampler2D uVelocity, uSource; uniform vec2 velTexel; uniform float dt, dissipation;
    void main() {
      vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * velTexel;
      gl_FragColor = texture2D(uSource, coord) / (1.0 + dissipation * dt);
    }`,
  curl: `precision highp float; varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uVelocity;
    void main() {
      float c = texture2D(uVelocity, vR).y - texture2D(uVelocity, vL).y - texture2D(uVelocity, vT).x + texture2D(uVelocity, vB).x;
      gl_FragColor = vec4(0.5 * c, 0.0, 0.0, 1.0);
    }`,
  vorticity: `precision highp float; varying vec2 vUv, vL, vR, vT, vB;
    uniform sampler2D uVelocity, uCurl; uniform float curl, dt;
    void main() {
      float L = texture2D(uCurl, vL).x, R = texture2D(uCurl, vR).x, T = texture2D(uCurl, vT).x, B = texture2D(uCurl, vB).x;
      float C = texture2D(uCurl, vUv).x;
      vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
      f /= length(f) + 0.0001;
      f *= curl * C;
      f.y *= -1.0;
      vec2 v = texture2D(uVelocity, vUv).xy + f * dt;
      gl_FragColor = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0);
    }`,
  divergence: `precision highp float; varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uVelocity;
    void main() {
      float L = texture2D(uVelocity, vL).x, R = texture2D(uVelocity, vR).x, T = texture2D(uVelocity, vT).y, B = texture2D(uVelocity, vB).y;
      vec2 C = texture2D(uVelocity, vUv).xy;
      if (vL.x < 0.0) L = -C.x;
      if (vR.x > 1.0) R = -C.x;
      if (vT.y > 1.0) T = -C.y;
      if (vB.y < 0.0) B = -C.y;
      gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
    }`,
  clear: `precision highp float; varying vec2 vUv; uniform sampler2D uTexture; uniform float value;
    void main() { gl_FragColor = value * texture2D(uTexture, vUv); }`,
  pressure: `precision highp float; varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uPressure, uDivergence;
    void main() {
      float L = texture2D(uPressure, vL).x, R = texture2D(uPressure, vR).x, T = texture2D(uPressure, vT).x, B = texture2D(uPressure, vB).x;
      gl_FragColor = vec4((L + R + B + T - texture2D(uDivergence, vUv).x) * 0.25, 0.0, 0.0, 1.0);
    }`,
  gradient: `precision highp float; varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uPressure, uVelocity;
    void main() {
      float L = texture2D(uPressure, vL).x, R = texture2D(uPressure, vR).x, T = texture2D(uPressure, vT).x, B = texture2D(uPressure, vB).x;
      gl_FragColor = vec4(texture2D(uVelocity, vUv).xy - vec2(R - L, T - B), 0.0, 1.0);
    }`,
  // Screen pass, premultiplied. Smoke: density sets opacity, the dye keeps its hue at full
  // strength (so thin smoke stays violet/lime). Under it, the incoming word builds up from the
  // bottom of its box as the smoke rises: smoke-coloured and wavering at the edge, white below.
  display: `precision highp float; varying vec2 vUv;
    uniform sampler2D uTexture, uMaskB; uniform vec4 uBoxB;
    uniform float uFade, uWordFade, uReveal, uTime, uSeed; ${NOISE}
    void main() {
      vec3 c = texture2D(uTexture, vUv).rgb;
      float m = max(c.r, max(c.g, c.b));
      vec3 hue = c / max(m, 0.0001);
      float a = clamp(pow(m, 0.75), 0.0, 1.0) * uFade;

      float along = clamp((vUv.y - uBoxB.y) / max(uBoxB.w - uBoxB.y, 0.001), 0.0, 1.0); // 0 bottom, 1 top
      float q = noise(vUv * vec2(9.0, 3.5) + vec2(0.0, -uTime * 1.3) + uSeed);
      float edge = uReveal * 1.5 - along + (q - 0.5) * 0.35;
      float solid = smoothstep(0.1, 0.45, edge);
      // Still-forming letters waver like smoke; settled ones are crisp.
      vec2 wobble = (vec2(noise(vUv * 30.0 + uTime * 3.0), noise(vUv * 30.0 - uTime * 3.0)) - 0.5) * 0.012 * (1.0 - solid);
      float word = texture2D(uMaskB, vUv + wobble).a * smoothstep(0.0, 0.2, edge) * uWordFade;
      vec3 tint = mix(vec3(0.647, 0.58, 1.0), vec3(0.831, 0.882, 0.376), smoothstep(0.3, 0.7, noise(vUv * vec2(5.0, 2.0) + uSeed + 7.0)));
      vec3 wc = mix(tint, vec3(1.0), solid);

      gl_FragColor = vec4(hue * a + wc * word * (1.0 - a), a + word * (1.0 - a));
    }`,
};

type Program = {
  prog: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
};
type FBO = {
  tex: WebGLTexture;
  fb: WebGLFramebuffer;
  w: number;
  h: number;
  texel: [number, number];
};
type Double = { read: FBO; write: FBO; swap(): void };

const VIOLET = [0.647, 0.58, 1.0]; // --color-violet-glow
const LIME = [0.831, 0.882, 0.376]; // --color-lime

export class FluidSmoke {
  readonly duration = 2.1;
  private revealStart = 0.12; // the new word starts building under the rising smoke
  private revealEnd = 1.1;
  private revealAt = 1.3; // DOM text takes over (crossfade with the canvas word)
  private seed = 0;
  private boxB: [number, number, number, number] = [0, 0, 1, 1]; // incoming word, uv (x0, y0, x1, y1)
  private gl: WebGLRenderingContext | WebGL2RenderingContext;
  private p: Record<keyof typeof FRAG, Program>;
  private half: { internal: number; format: number; type: number };
  private vel!: Double;
  private dye!: Double;
  private div!: FBO;
  private curlFbo!: FBO;
  private pres!: Double;
  private maskTex: WebGLTexture;
  private maskTexB: WebGLTexture;
  private t = 0;
  private running = false;
  private revealed = false;
  private onReveal: (() => void) | null = null;
  private sized = "";

  constructor(
    private canvas: HTMLCanvasElement,
    private dyeRes: number,
    allowSoftware = false,
  ) {
    const opts = {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
    };
    const gl2 = canvas.getContext(
      "webgl2",
      opts,
    ) as WebGL2RenderingContext | null;
    const gl: WebGLRenderingContext | WebGL2RenderingContext | null =
      gl2 ?? (canvas.getContext("webgl", opts) as WebGLRenderingContext | null);
    if (!gl) throw new Error("no webgl");
    this.gl = gl;

    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info
      ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
      : "";
    if (
      !allowSoftware &&
      /swiftshader|llvmpipe|software|basic render/i.test(renderer)
    )
      throw new Error("software webgl");

    if (gl2) {
      if (
        !gl2.getExtension("EXT_color_buffer_float") &&
        !gl2.getExtension("EXT_color_buffer_half_float")
      )
        throw new Error("no float fbo");
      this.half = {
        internal: gl2.RGBA16F,
        format: gl2.RGBA,
        type: gl2.HALF_FLOAT,
      };
    } else {
      const hf = gl.getExtension("OES_texture_half_float");
      if (!hf || !gl.getExtension("OES_texture_half_float_linear"))
        throw new Error("no half float");
      this.half = {
        internal: gl.RGBA,
        format: gl.RGBA,
        type: hf.HALF_FLOAT_OES,
      };
    }

    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    this.p = Object.fromEntries(
      Object.entries(FRAG).map(([k, src]) => [k, this.program(src)]),
    ) as Record<keyof typeof FRAG, Program>;

    const maskTexture = () => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };
    this.maskTex = maskTexture();
    this.maskTexB = maskTexture();

    this.resize();
    // Probe: the half-float target must actually be renderable here.
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dye.read.fb);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw new Error("fbo incomplete");
  }

  get busy() {
    return this.running;
  }

  /** Gives the context back to the browser (see whileNear). */
  destroy() {
    // mid-swap: let the incoming words show now, or they'd stay hidden
    if (this.running && !this.revealed) this.onReveal?.();
    this.running = false;
    this.onReveal = null;
    if (!this.gl.isContextLost())
      this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  /** `from` goes up in smoke, `to` forms out of it; `onReveal` fires when `to`'s letters are whole. */
  swap(
    from: HTMLElement,
    to: HTMLElement,
    rtl: boolean,
    onHide: () => void,
    onReveal: () => void,
  ) {
    this.resize();
    const gl = this.gl;
    this.uploadMask(from, rtl, this.maskTex);
    this.boxB = this.uploadMask(to, rtl, this.maskTexB);

    // Fresh fields, then pour the word in.
    for (const f of [this.vel, this.dye, this.pres]) {
      this.clearFbo(f.read);
      this.clearFbo(f.write);
    }
    const seed = (this.seed = Math.random() * 100);
    this.run(
      this.p.injectDye,
      this.dye.write,
      { uTarget: this.dye.read, uMask: this.maskTex },
      (u) => {
        gl.uniform3fv(u.uA, VIOLET);
        gl.uniform3fv(u.uB, LIME);
        gl.uniform1f(u.uSeed, seed);
        gl.uniform1f(u.uAmount, 1.25);
        gl.uniform1f(u.uWhite, 0.25);
        gl.uniform1f(u.uWisp, 0);
      },
    );
    this.dye.swap();
    this.run(
      this.p.injectDye,
      this.dye.write,
      { uTarget: this.dye.read, uMask: this.maskTexB },
      (u) => {
        gl.uniform3fv(u.uA, VIOLET);
        gl.uniform3fv(u.uB, LIME);
        gl.uniform1f(u.uSeed, seed + 31);
        gl.uniform1f(u.uAmount, 0.55);
        gl.uniform1f(u.uWhite, 0);
        gl.uniform1f(u.uWisp, 0);
      },
    );
    this.dye.swap();
    for (const [mask, up, side] of [
      [this.maskTex, 55, 90],
      [this.maskTexB, 35, 110],
    ] as const) {
      this.run(
        this.p.injectVel,
        this.vel.write,
        { uTarget: this.vel.read, uMask: mask },
        (u) => {
          gl.uniform1f(u.uSeed, seed + up);
          gl.uniform1f(u.uUp, up);
          gl.uniform1f(u.uSide, side);
        },
      );
      this.vel.swap();
    }

    this.t = 0;
    this.revealed = false;
    this.onReveal = onReveal;
    this.running = true;
    onHide();
  }

  step(dtIn: number) {
    if (!this.running) return;
    const dt = Math.min(dtIn, 1 / 30);
    this.t += dt;
    const gl = this.gl;
    const t = this.t;
    const vel = this.vel;

    this.run(
      this.p.buoyancy,
      vel.write,
      { uVelocity: vel.read, uDye: this.dye.read },
      (u) => {
        gl.uniform1f(u.uLift, t < 0.9 ? 70 : 35);
        gl.uniform1f(u.dt, dt);
      },
    );
    vel.swap();
    this.run(this.p.curl, this.curlFbo, { uVelocity: vel.read });
    this.run(
      this.p.vorticity,
      vel.write,
      { uVelocity: vel.read, uCurl: this.curlFbo },
      (u) => {
        gl.uniform1f(u.curl, 28);
        gl.uniform1f(u.dt, dt);
      },
    );
    vel.swap();
    this.run(this.p.divergence, this.div, { uVelocity: vel.read });
    this.run(this.p.clear, this.pres.write, { uTexture: this.pres.read }, (u) =>
      gl.uniform1f(u.value, 0.8),
    );
    this.pres.swap();
    for (let i = 0; i < 18; i++) {
      this.run(this.p.pressure, this.pres.write, {
        uPressure: this.pres.read,
        uDivergence: this.div,
      });
      this.pres.swap();
    }
    this.run(this.p.gradient, vel.write, {
      uPressure: this.pres.read,
      uVelocity: vel.read,
    });
    vel.swap();
    this.run(
      this.p.advection,
      vel.write,
      { uVelocity: vel.read, uSource: vel.read },
      (u) => {
        gl.uniform2fv(u.velTexel, vel.read.texel);
        gl.uniform1f(u.dt, dt);
        gl.uniform1f(u.dissipation, 0.25);
      },
    );
    vel.swap();
    this.run(
      this.p.advection,
      this.dye.write,
      { uVelocity: vel.read, uSource: this.dye.read },
      (u) => {
        gl.uniform2fv(u.velTexel, vel.read.texel);
        gl.uniform1f(u.dt, dt);
        gl.uniform1f(u.dissipation, t < 0.8 ? 0.3 : 1.3); // hold the cover, then thin out
      },
    );
    this.dye.swap();

    // To screen.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const fade = 1 - Math.max(0, (t - (this.duration - 0.5)) / 0.5);
    const reveal = Math.min(
      1,
      Math.max(0, (t - this.revealStart) / (this.revealEnd - this.revealStart)),
    );
    // The DOM text (same pixels) fades in first; only once it's opaque does the canvas word go,
    // so the handover never dims.
    const wordFade =
      1 - Math.min(1, Math.max(0, (t - this.revealAt - 0.5) / 0.15));
    this.run(
      this.p.display,
      null,
      { uTexture: this.dye.read, uMaskB: this.maskTexB },
      (u) => {
        gl.uniform1f(u.uFade, fade);
        gl.uniform1f(u.uWordFade, wordFade);
        gl.uniform1f(u.uReveal, reveal);
        gl.uniform1f(u.uTime, t);
        gl.uniform4fv(u.uBoxB, this.boxB);
        gl.uniform1f(u.uSeed, this.seed);
      },
    );

    if (!this.revealed && t >= this.revealAt) {
      this.revealed = true;
      this.onReveal?.();
    }
    if (t >= this.duration) {
      this.running = false;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  }

  // ---- plumbing ----------------------------------------------------------------------------

  /** Rasterise a word (page font, same framing as the canvas) into a mask texture; returns its
   *  box in uv space (y up, as the shaders see it). */
  // The word's letters as a mask. A word that wraps over lines is marked up as parts ([data-w]);
  // each part is drawn at its own place.
  private uploadMask(
    el: HTMLElement,
    rtl: boolean,
    tex: WebGLTexture,
  ): [number, number, number, number] {
    const gl = this.gl;
    const box = this.canvas.getBoundingClientRect();
    const mask = document.createElement("canvas");
    mask.width = this.dye.read.w;
    mask.height = this.dye.read.h;
    const g = mask.getContext("2d")!;
    const cs = getComputedStyle(el);
    g.scale(mask.width / box.width, mask.height / box.height);
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ("letterSpacing" in g)
      (
        g as CanvasRenderingContext2D & { letterSpacing: string }
      ).letterSpacing = cs.letterSpacing;
    g.direction = rtl ? "rtl" : "ltr";
    g.textAlign = rtl ? "right" : "left";
    g.fillStyle = "#fff";
    const parts = el.querySelectorAll<HTMLElement>("[data-w]");
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity;
    for (const part of parts.length ? Array.from(parts) : [el]) {
      const range = document.createRange();
      range.selectNodeContents(part);
      const r = range.getBoundingClientRect();
      const text = part.textContent ?? "";
      const m = g.measureText(text);
      // CSS centres the font's content area (ascent + descent) in the line box; match that.
      const contentH = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
      const baseline =
        r.top - box.top + (r.height - contentH) / 2 + m.fontBoundingBoxAscent;
      g.fillText(text, (rtl ? r.right : r.left) - box.left, baseline);
      left = Math.min(left, r.left - box.left);
      right = Math.max(right, r.right - box.left);
      top = Math.min(top, baseline - m.actualBoundingBoxAscent); // ink box, CSS px within the canvas
      bottom = Math.max(bottom, baseline + m.actualBoundingBoxDescent);
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    return [
      left / box.width,
      1 - bottom / box.height,
      right / box.width,
      1 - top / box.height,
    ];
  }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const ch = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    const key = `${cw}x${ch}`;
    if (key === this.sized) return;
    this.sized = key;
    this.canvas.width = cw;
    this.canvas.height = ch;
    const aspect = cw / ch;
    const res = (short: number) =>
      aspect >= 1
        ? [Math.round(short * aspect), short]
        : [short, Math.round(short / aspect)];
    const [sw, sh] = res(128);
    const [dw, dh] = res(this.dyeRes);
    this.vel = this.double(sw, sh);
    this.pres = this.double(sw, sh);
    this.div = this.fbo(sw, sh);
    this.curlFbo = this.fbo(sw, sh);
    this.dye = this.double(dw, dh);
  }

  private program(frag: string): Program {
    const gl = this.gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    const u: Record<string, WebGLUniformLocation | null> = {};
    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(prog, i)!.name;
      u[name] = gl.getUniformLocation(prog, name);
    }
    return { prog, u };
  }

  private fbo(w: number, h: number): FBO {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      this.half.internal,
      w,
      h,
      0,
      this.half.format,
      this.half.type,
      null,
    );
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      tex,
      0,
    );
    return { tex, fb, w, h, texel: [1 / w, 1 / h] };
  }

  private double(w: number, h: number): Double {
    const d = {
      read: this.fbo(w, h),
      write: this.fbo(w, h),
      swap() {
        [d.read, d.write] = [d.write, d.read];
      },
    };
    return d;
  }

  private clearFbo(f: FBO) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb);
    gl.viewport(0, 0, f.w, f.h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /** Draw a full-screen pass of `p` into `target` (null = canvas), binding textures by name. */
  private run(
    p: Program,
    target: FBO | null,
    textures: Record<string, FBO | WebGLTexture>,
    set?: (u: Program["u"]) => void,
  ) {
    const gl = this.gl;
    gl.useProgram(p.prog);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const texel = target
      ? target.texel
      : ([1 / this.canvas.width, 1 / this.canvas.height] as [number, number]);
    gl.uniform2fv(p.u.texelSize, texel);
    let unit = 0;
    for (const [name, t] of Object.entries(textures)) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, "tex" in t ? t.tex : t);
      gl.uniform1i(p.u[name], unit++);
    }
    set?.(p.u);
    if (target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
      gl.viewport(0, 0, target.w, target.h);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
