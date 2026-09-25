// The hero's transformation effect in plain WebGL1 (no three.js: this runs on the first screen,
// where 600KB of 3D library would cost more than the effect is worth).
//
// Per portrait: base + wizard images (with alpha) and their depth maps.
// - progress 0→1 grows a noisy "liquid" front from `origin`; nearer pixels (brighter depth) are
//   reached first, so the magic starts at the hands, staff and face and flows back.
// - a lime rim + sparks ride the front; the rim fades once the whole figure has turned.
// - `pointer` = pointer position relative to the portrait's centre (−0.5…0.5, y up). The figure
//   follows it, nearer parts more (mina-massoud.com's model). The pivot sits just above the
//   background rather than at 0.5: in these depth maps the hands and props are the nearest thing
//   and a hooded face lands around 0.4, which a 0.5 pivot would send the wrong way.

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
uniform vec2 uPointer;
uniform float uProgress;
uniform float uTime;
uniform float uAspect;
uniform vec3 uGlow;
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
  float dB = texture2D(uDepthB, vUv).r;
  float dW = texture2D(uDepthW, vUv).r;
  float near = max(dB, dW);

  float n = fbm(vUv * aspect * 5.0 + vec2(0.0, uTime * 0.35));
  float dist = length((vUv - uOrigin) * aspect);
  // Calibrated so the front crosses the whole card evenly over 0→1 (the farthest corner is ~0.62
  // away from the default origin); depth and noise only bend the front, they don't outrun it.
  float field = dist - (near * 0.22 + n * 0.12) * uProgress;
  float edge = uProgress * 0.78 - field;
  float mask = smoothstep(0.0, 0.035, edge);

  float depth = mix(dB, dW, mask);
  vec2 uv = vUv - uPointer * (depth - 0.2) * 0.06;
  vec4 b = texture2D(uBase, uv);
  vec4 w = texture2D(uWizard, uv);
  vec4 col = mix(b, w, mask); // premultiplied

  float gate = smoothstep(0.0, 0.06, uProgress) * (1.0 - smoothstep(0.82, 1.0, uProgress));
  float body = mix(0.06, 1.0, max(b.a, w.a)); // keep the rim on the figure, barely in empty space
  float rim = (exp(-abs(edge) * 70.0) * 0.9 + exp(-abs(edge) * 320.0) * 0.8) * gate * body;
  float sparks = step(0.955, noise(vUv * aspect * 110.0 + uTime * 4.0)) * exp(-abs(edge) * 40.0) * gate;
  float glowA = clamp(rim + sparks * 1.5, 0.0, 1.0);

  gl_FragColor = vec4(col.rgb + uGlow * glowA, max(col.a, glowA * 0.85));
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
  pointer: [number, number] = [0, 0];

  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private textures: WebGLTexture[] = [];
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

    for (const name of ["uBase", "uWizard", "uDepthB", "uDepthW", "uOrigin", "uPointer", "uProgress", "uTime", "uAspect", "uGlow"]) {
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
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      this.textures.push(tex);
    });
    ["uBase", "uWizard", "uDepthB", "uDepthW"].forEach((name, unit) => gl.uniform1i(this.uniforms[name], unit));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.round(this.canvas.clientWidth * dpr);
    const h = Math.round(this.canvas.clientHeight * dpr);
    if (w && h && (this.canvas.width !== w || this.canvas.height !== h)) {
      this.canvas.width = w;
      this.canvas.height = h;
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
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uAspect, this.canvas.width / Math.max(this.canvas.height, 1));
    gl.uniform2f(u.uOrigin, this.origin[0], this.origin[1]);
    gl.uniform2f(u.uPointer, this.pointer[0], this.pointer[1]);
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
