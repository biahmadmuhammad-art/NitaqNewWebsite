// The hero's transformation effect in plain WebGL1 (no three.js: this runs on the first screen,
// where 600KB of 3D library would cost more than the effect is worth).
//
// Per portrait: base + wizard images (with alpha) and their depth maps.
// - progress 0→1 grows a noisy "liquid" front from `origin`; nearer pixels (brighter depth) are
//   reached first, so the magic starts at the hands, staff and face and flows back.
// - the front burns: ahead of it the old look scorches, the edge itself is ragged with a white-hot
//   core inside a lime rim and a violet haze, embers lift off it and drift up, and behind it the
//   new look stays charged for a moment (overexposed, lime cooling to violet, runes flickering).
//   All of it fades once the whole figure has turned.
// - No per-pixel depth warp: it bent faces and slid the figure inside its own outline (a visible
//   second image). The portrait moves as one piece; HeroStage turns and shifts its frame.

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
uniform sampler2D uBase, uWizard, uDepthB, uDepthW;
uniform vec2 uOrigin;
uniform float uProgress;
uniform float uTime;
uniform float uAspect;
uniform vec3 uGlow;
uniform float uCharge;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

void main() {
  vec2 aspect = vec2(uAspect, 1.0);
  vec2 p = vUv * aspect;
  vec4 b = texture2D(uBase, vUv);
  vec4 w = texture2D(uWizard, vUv);
  float near = max(texture2D(uDepthB, vUv).r, texture2D(uDepthW, vUv).r);

  // Noise and depth lead, distance from the pointer only biases: the magic breaks out as several
  // separate shapes at once (the nearest parts — face, hands, props — first), which grow and merge.
  // The fine noise makes the front ragged, like a burning edge.
  float n = fbm(p * 5.0 + vec2(0.0, uTime * 0.35));
  float fine = fbm(p * 22.0 - vec2(0.0, uTime * 0.9));
  float dist = length((vUv - uOrigin) * aspect);
  float field = dist * 0.55 + (1.0 - near) * 0.25 + n * 0.5 + (fine - 0.5) * 0.08;
  float edge = uProgress * 1.1 + 0.12 - field; // first shapes at ~0.08, all of it by ~0.9
  float mask = smoothstep(0.0, 0.02, edge);
  float gate = smoothstep(0.0, 0.06, uProgress) * (1.0 - smoothstep(0.82, 1.0, uProgress));

  // Ahead of the front the old look scorches, like paper about to catch.
  float scorch = smoothstep(-0.1, 0.0, edge) * (1.0 - mask) * gate;
  b.rgb *= 1.0 - scorch * 0.7;
  // Behind it the new look is still charged: overexposed, lime cooling to violet.
  float charge = exp(-max(edge, 0.0) * 16.0) * mask * gate;
  w.rgb += w.a * charge * mix(uGlow, vec3(0.62, 0.55, 1.0), smoothstep(0.0, 0.1, edge)) * 0.6 * uCharge;
  vec4 col = mix(b, w, mask);

  float body = mix(0.12, 1.0, max(b.a, w.a)); // the rim lives mostly on the figure
  float ae = abs(edge);
  float core = exp(-ae * 420.0) * body;       // white-hot line
  float rim = exp(-ae * 90.0) * 0.9 * body;   // lime rim
  float haze = exp(-ae * 22.0) * 0.3 * body;  // violet haze
  float sparks = step(0.955, noise(p * 110.0 + uTime * 4.0)) * exp(-ae * 40.0) * 1.5;
  // Embers: grains lifting off the front, drifting up.
  vec2 eg = vec2(p.x * 90.0, p.y * 90.0 - uTime * 7.0);
  float ember = step(0.9, noise(eg)) * step(0.55, noise(eg * 0.37 + 11.0))
    * smoothstep(-0.18, -0.01, edge) * (1.0 - smoothstep(0.0, 0.02, edge)) * 1.4;
  // Glints: round specks flickering on the charged new look.
  vec2 cell = p * 70.0;
  float speck = smoothstep(0.3, 0.05, length(fract(cell) - 0.5));
  float runes = step(0.975, hash(floor(cell) + floor(uTime * 8.0))) * speck * charge * w.a * 1.4;

  // The frame is cropped tight to the figure, so glow drawn in the air around it would be cut by
  // the frame's rectangle into straight lines: fade all of it out toward the borders.
  vec2 border = min(vUv, 1.0 - vUv) / vec2(0.06 / uAspect, 0.08);
  float fade = gate * smoothstep(0.0, 1.0, min(border.x, border.y));
  vec3 glow = (uGlow * (rim + sparks + ember + runes) + vec3(1.0, 1.0, 0.86) * core + vec3(0.6, 0.5, 1.0) * haze) * fade;
  float glowA = clamp(rim + core + haze * 0.6 + sparks + ember + runes, 0.0, 1.0) * fade;

  gl_FragColor = vec4(col.rgb + glow, max(col.a, glowA * 0.85));
}`;

export type PortraitUrls = { base: string; wizard: string; depthBase: string; depthWizard: string };

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

export class MagicPortrait {
  progress = 0;
  origin: [number, number] = [0.5, 0.55];
  /** How hard the freshly revealed image glows (1 = the hero's dark portraits; light screenshots want less). */
  charge = 1;
  /**
   * null (the hero): the images already have the canvas's proportions and fill it.
   * A number (0–1): crop the images to fill the canvas, like object-fit: cover, keeping this point
   * of their width (or height) in view — for screenshots shown in a differently shaped card.
   */
  cover: number | null = null;

  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private textures: WebGLTexture[] = [];
  private colorSources: HTMLImageElement[] = [];
  private scratch = document.createElement("canvas");
  private buffer: WebGLBuffer;
  private time = 0;
  private resizeObserver: ResizeObserver;
  lost = false;
  private destroyed = false;

  /**
   * Throws if WebGL is unavailable — callers fall back to the plain <img> layers.
   * `onInvalidate` fires when the canvas was cleared (resize) and needs a fresh frame.
   */
  constructor(
    private canvas: HTMLCanvasElement,
    private onLost: () => void,
    private onInvalidate: () => void,
    allowSoftware = false,
  ) {
    // No GPU (software rendering) → no effect: the shader would stall the page on weak devices.
    const gl = canvas.getContext("webgl", {
      premultipliedAlpha: true,
      alpha: true,
      antialias: false,
      failIfMajorPerformanceCaveat: !allowSoftware,
    });
    if (!gl) throw new Error("WebGL unavailable");
    // failIfMajorPerformanceCaveat doesn't catch every software renderer (headless Chrome's
    // SwiftShader slips through), so check the renderer's name too.
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    if (!allowSoftware && /swiftshader|llvmpipe|software|basic render/i.test(renderer)) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      throw new Error(`Software WebGL (${renderer})`);
    }
    this.gl = gl;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link");
    this.program = program;
    gl.useProgram(program);

    this.buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    for (const name of ["uBase", "uWizard", "uDepthB", "uDepthW", "uOrigin", "uProgress", "uTime", "uAspect", "uGlow", "uCharge"]) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }
    // Brand lime (#D4E160).
    gl.uniform3f(this.uniforms.uGlow, 0.831, 0.882, 0.376);

    canvas.addEventListener("webglcontextlost", this.handleLost);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
  }

  private handleLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
    this.onLost();
  };

  async load(urls: PortraitUrls) {
    const images = await Promise.all([urls.base, urls.wizard, urls.depthBase, urls.depthWizard].map(loadImage));
    if (this.destroyed) return;
    const gl = this.gl;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    images.forEach((img, unit) => {
      const tex = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (unit > 1) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); // depth: smooth, any size
      this.textures.push(tex);
    });
    this.colorSources = images.slice(0, 2);
    this.uploadColor();
    ["uBase", "uWizard", "uDepthB", "uDepthW"].forEach((name, unit) => gl.uniform1i(this.uniforms[name], unit));
  }

  // The portraits go to the GPU already scaled to the canvas's exact pixel size, by the browser's
  // high-quality resampler. Sampled raw, a 1080px image drawn at ~450px skips pixels: jagged hair,
  // harsh faces, ragged cut-outs. Re-done whenever the canvas changes size.
  private uploadColor() {
    const { width, height } = this.canvas;
    if (!this.colorSources.length || !width || !height) return;
    const gl = this.gl;
    this.scratch.width = width;
    this.scratch.height = height;
    const g = this.scratch.getContext("2d")!;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    this.colorSources.forEach((img, unit) => {
      g.clearRect(0, 0, width, height);
      if (this.cover === null) g.drawImage(img, 0, 0, width, height);
      else {
        const iw = img.naturalWidth, ih = img.naturalHeight, ca = width / height;
        const [sw, sh] = iw / ih > ca ? [ih * ca, ih] : [iw, iw / ca];
        g.drawImage(img, (iw - sw) * this.cover, (ih - sh) * this.cover, sw, sh, 0, 0, width, height);
      }
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[unit]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.scratch);
    });
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(this.canvas.clientWidth * dpr);
    const h = Math.round(this.canvas.clientHeight * dpr);
    if (w && h && (this.canvas.width !== w || this.canvas.height !== h)) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.uploadColor();
      this.onInvalidate(); // resizing a canvas clears it
    }
  }

  render(dt: number) {
    if (this.lost || this.textures.length < 4) return;
    this.time += dt;
    const gl = this.gl;
    const u = this.uniforms;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.uProgress, this.progress);
    gl.uniform1f(u.uCharge, this.charge);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uAspect, this.canvas.width / Math.max(this.canvas.height, 1));
    gl.uniform2f(u.uOrigin, this.origin[0], this.origin[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  destroy() {
    this.destroyed = true;
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener("webglcontextlost", this.handleLost);
    const gl = this.gl;
    this.textures.forEach((t) => gl.deleteTexture(t));
    gl.deleteBuffer(this.buffer);
    gl.deleteProgram(this.program);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
