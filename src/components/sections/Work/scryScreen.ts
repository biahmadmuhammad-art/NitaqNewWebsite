// A project screen as a scrying pool (plain WebGL1). It shows a window onto a full-length page
// screenshot; `scroll` (0 top → 1 bottom) moves the window down the page, and touching the surface
// (`ripple`) sends rings across it that bend the image and glow lime on their crests. While
// `stir` is up, the surface shimmers faintly, as if alive.

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const MAX_RIPPLES = 4;
const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform float uAspect;   // canvas width / height
uniform vec2 uWindow;    // the visible part of the page, as fractions of its width and height
uniform float uFocus;    // where the window sits across the page (0 left, 1 right)
uniform float uScroll;   // where it sits down the page
uniform float uTime;
uniform float uStir;
uniform vec3 uRipples[${MAX_RIPPLES}]; // x, y (0–1, y up), age in seconds (<0 = unused)
uniform vec3 uGlow;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  vec2 asp = vec2(uAspect, 1.0);
  float crest = 0.0;
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    vec3 r = uRipples[i];
    if (r.z < 0.0) continue;
    vec2 d = (uv - r.xy) * asp;
    float dist = length(d);
    float front = r.z * 0.9;                       // the ring spreads at 0.9 heights / second
    float ring = exp(-pow((dist - front) * 9.0, 2.0));
    float fade = exp(-r.z * 1.3);
    float wave = sin((dist - front) * 70.0) * ring * fade;
    uv += (d / max(dist, 1e-4)) / asp * wave * 0.012;
    crest += ring * fade;
  }
  // a living shimmer while stirred
  uv += vec2(sin(uv.y * 24.0 + uTime * 2.1), cos(uv.x * 20.0 + uTime * 1.7)) * 0.0022 * uStir;

  vec2 page = vec2(uFocus * (1.0 - uWindow.x) + clamp(uv.x, 0.0, 1.0) * uWindow.x,
                   uScroll * (1.0 - uWindow.y) + (1.0 - clamp(uv.y, 0.0, 1.0)) * uWindow.y);
  vec3 col = texture2D(uTex, page).rgb;
  col += uGlow * min(crest, 1.0) * 0.35;
  gl_FragColor = vec4(col, 1.0);
}`;

function shader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

export class ScryScreen {
  scroll = 0;
  stir = 0;
  /** Where the window sits across the page (0 left, 1 right). */
  focus = 0.5;
  /** How much of the page's width the window shows: less than 1 zooms in so the text reads. */
  zoom = 0.86;
  private gl: WebGLRenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private tex: WebGLTexture | null = null;
  private img: HTMLImageElement | null = null;
  private ripples: { x: number; y: number; age: number }[] = [];
  private time = 0;
  private ro: ResizeObserver;
  private scratch = document.createElement("canvas");

  /** Throws without (hardware) WebGL: the caller keeps the plain <img>. */
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) throw new Error("no webgl");
    this.gl = gl;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of [
      "uTex",
      "uAspect",
      "uWindow",
      "uFocus",
      "uScroll",
      "uTime",
      "uStir",
      "uRipples",
      "uGlow",
    ])
      this.u[n] = gl.getUniformLocation(prog, n);
    gl.uniform3f(this.u.uGlow, 0.831, 0.882, 0.376);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
  }

  async load(src: string) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    await img.decode();
    this.img = img;
    this.resize();
  }

  // The page goes to the GPU pre-scaled by the browser's resampler to the size it's shown at, so
  // the text stays crisp (sampling a 960px page at ~450px would skip pixels).
  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(this.canvas.clientWidth * dpr),
      h = Math.round(this.canvas.clientHeight * dpr);
    if (!w || !h || !this.img) return;
    this.canvas.width = w;
    this.canvas.height = h;
    const gl = this.gl;
    const tw = Math.min(2048, Math.round(w / this.zoom));
    const th = Math.min(
      4096,
      Math.round((tw * this.img.naturalHeight) / this.img.naturalWidth),
    );
    this.scratch.width = tw;
    this.scratch.height = th;
    const g = this.scratch.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(this.img, 0, 0, tw, th);
    if (!this.tex) this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGB,
      gl.RGB,
      gl.UNSIGNED_BYTE,
      this.scratch,
    );
    this.render(0);
  }

  /** Touch the surface at (x, y) in 0–1 card coordinates, y up. */
  ripple(x: number, y: number) {
    this.ripples.push({ x, y, age: 0 });
    if (this.ripples.length > MAX_RIPPLES) this.ripples.shift();
  }

  /** True while something is still moving (ripples spreading or the surface stirred). */
  get busy() {
    return this.ripples.length > 0 || this.stir > 0.001;
  }

  render(dt: number) {
    if (!this.tex || !this.img) return;
    const gl = this.gl;
    this.time += dt;
    this.ripples.forEach((r) => (r.age += dt));
    this.ripples = this.ripples.filter((r) => r.age < 3);
    const aspect = this.canvas.width / this.canvas.height;
    const winW = this.zoom;
    const winH = Math.min(
      1,
      (winW * this.img.naturalWidth) / aspect / this.img.naturalHeight,
    );
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u.uAspect, aspect);
    gl.uniform2f(this.u.uWindow, winW, winH);
    gl.uniform1f(this.u.uFocus, this.focus);
    gl.uniform1f(this.u.uScroll, this.scroll);
    gl.uniform1f(this.u.uTime, this.time);
    gl.uniform1f(this.u.uStir, this.stir);
    const data = new Float32Array(MAX_RIPPLES * 3).fill(-1);
    this.ripples.forEach((r, i) => data.set([r.x, r.y, r.age], i * 3));
    gl.uniform3fv(this.u.uRipples, data);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  destroy() {
    this.ro.disconnect();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
