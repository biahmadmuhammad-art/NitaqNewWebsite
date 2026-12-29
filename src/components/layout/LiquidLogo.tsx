"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import { freshCanvas, whileNear } from "@/lib/whileNear";
import styles from "./liquidLogo.module.css";

// The footer's giant wordmark (after metikulous.design's name): where the pointer passes, the letters
// rise up in layers, stacked copies stepping upward like strata, each with a lit top edge, then
// they sink back. WebGL1: a small "height" field (ping-pong textures) that the pointer raises and
// that spreads a little and sinks on its own; the display pass stacks the wordmark N times, each
// copy lifted by its share of the height there. It only draws while something is still moving.
// Without WebGL, or with reduced motion: the plain wordmark.

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const STEP = `precision highp float; varying vec2 uv;
uniform sampler2D prev; uniform vec2 pointer; uniform float amount; uniform float aspect; uniform float radius; uniform vec2 texel;
float at(vec2 q){ return texture2D(prev, q).x; }
void main(){
  float h = at(uv);
  float n = (at(uv + vec2(texel.x, 0.0)) + at(uv - vec2(texel.x, 0.0)) + at(uv + vec2(0.0, texel.y)) + at(uv - vec2(0.0, texel.y))) * 0.25;
  h = max(0.0, mix(h, n, 0.3) * 0.968 - 1.5 / 255.0);          // spread a little, and sink (the constant beats 8-bit rounding)
  vec2 d = (uv - pointer) * vec2(aspect, 1.0);
  h += amount * exp(-dot(d, d) / radius);                      // the pointer raises it
  gl_FragColor = vec4(min(h, 1.0), 0.0, 0.0, 1.0);
}`;
const SHOW = `precision highp float; varying vec2 uv;
uniform sampler2D field; uniform sampler2D mark; uniform float rise; uniform float px;
uniform vec3 front; uniform vec3 near; uniform vec3 far; uniform vec3 lip;
float m(vec2 q){ return texture2D(mark, q).a; }
const int N = 8;
void main(){
  float h = smoothstep(0.0, 1.0, texture2D(field, uv).x);
  vec4 acc = vec4(0.0);
  for (int k = 0; k < N; k++) {                                // front to back
    float f = float(k) / float(N - 1);
    vec2 q = uv - vec2(0.0, f * h * rise);                      // this layer, lifted
    float a = m(q);
    if (a < 0.004) continue;
    vec3 col = front;
    if (k > 0) {
      float top = a * (1.0 - m(q + vec2(0.0, px * 2.5)));       // the layer's upper edge catches the light
      col = mix(mix(near, far, f), lip, top * (1.0 - f * 0.6));
    }
    acc.rgb += (1.0 - acc.a) * a * col;
    acc.a += (1.0 - acc.a) * a;
  }
  gl_FragColor = vec4(acc.rgb / max(acc.a, 0.0001), acc.a);
}`;

export function LiquidLogo({ src, alt }: { src: string; alt: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const wrap = wrapRef.current!;
    const plain = wrap.querySelector("img")!;
    // Alive only while the footer is near the screen (whileNear), a fresh canvas each time.
    return whileNear(wrap, () => {
      let canvas = wrap.querySelector("canvas")!;
      canvas = freshCanvas(canvas); // always: a released canvas can't work again
      const gl = canvas.getContext("webgl", {
        premultipliedAlpha: false,
        alpha: true,
        antialias: true,
      });
      if (!gl) return () => {};

      const compile = (vs: string, fs: string) => {
        const prog = gl.createProgram()!;
        for (const [type, src] of [
          [gl.VERTEX_SHADER, vs],
          [gl.FRAGMENT_SHADER, fs],
        ] as const) {
          const sh = gl.createShader(type)!;
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          gl.attachShader(prog, sh);
        }
        gl.linkProgram(prog);
        return prog;
      };
      const step = compile(VERT, STEP);
      const show = compile(VERT, SHOW);
      const quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const bindQuad = (prog: WebGLProgram) => {
        const loc = gl.getAttribLocation(prog, "p");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      };
      const tex = (
        w: number,
        h: number,
        data: TexImageSource | null = null,
      ) => {
        const t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (data)
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            data,
          );
        else {
          const zero = new Uint8Array(w * h * 4);
          for (let i = 0; i < zero.length; i += 4) {
            zero[i + 3] = 255; // flat: no height anywhere
          }
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            w,
            h,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            zero,
          );
        }
        return t;
      };

      // the velocity field: two textures, each with a framebuffer
      const FW = 192;
      let FH = 72;
      let fields: { t: WebGLTexture; fb: WebGLFramebuffer }[] = [];
      const makeFields = () => {
        fields = [0, 1].map(() => {
          const t = tex(FW, FH);
          const fb = gl.createFramebuffer()!;
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
          gl.framebufferTexture2D(
            gl.FRAMEBUFFER,
            gl.COLOR_ATTACHMENT0,
            gl.TEXTURE_2D,
            t,
            0,
          );
          return { t, fb };
        });
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      };

      let markTex: WebGLTexture | null = null;
      let aspect = 1;
      const img = new Image();
      img.src = src;
      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round(canvas.clientWidth * dpr),
          h = Math.round(canvas.clientHeight * dpr);
        if (!w || !h || !img.complete) return;
        canvas.width = w;
        canvas.height = h;
        aspect = w / h;
        FH = Math.max(24, Math.round(FW / aspect));
        makeFields();
        // the wordmark as a mask, drawn at the canvas's own size (with the same inset as the <img>)
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const g = c.getContext("2d")!;
        const cr = canvas.getBoundingClientRect(),
          ir = plain.getBoundingClientRect();
        g.drawImage(
          img,
          (ir.left - cr.left) * (w / cr.width),
          (ir.top - cr.top) * (h / cr.height),
          ir.width * (w / cr.width),
          ir.height * (h / cr.height),
        );
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        markTex = tex(w, h, c);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        wrap.dataset.gl = "on";
        frame(true);
      };

      let cur = 0;
      const pointer = { x: -1, y: -1, amount: 0 };
      let energy = 0;
      let raf = 0;
      const frame = (force = false) => {
        raf = 0;
        if (!markTex || !fields.length) return;
        const src0 = fields[cur],
          dst = fields[1 - cur];
        // 1. step the field
        gl.useProgram(step);
        bindQuad(step);
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
        gl.viewport(0, 0, FW, FH);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, src0.t);
        gl.uniform1i(gl.getUniformLocation(step, "prev"), 0);
        gl.uniform2f(
          gl.getUniformLocation(step, "pointer"),
          pointer.x,
          pointer.y,
        );
        gl.uniform1f(gl.getUniformLocation(step, "amount"), pointer.amount);
        gl.uniform1f(gl.getUniformLocation(step, "aspect"), aspect);
        gl.uniform1f(gl.getUniformLocation(step, "radius"), 0.02);
        gl.uniform2f(gl.getUniformLocation(step, "texel"), 1 / FW, 1 / FH);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        pointer.amount *= 0.6;
        cur = 1 - cur;
        // 2. show the wordmark through it
        gl.useProgram(show);
        bindQuad(show);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, dst.t);
        gl.uniform1i(gl.getUniformLocation(show, "field"), 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, markTex);
        gl.uniform1i(gl.getUniformLocation(show, "mark"), 1);
        gl.uniform1f(gl.getUniformLocation(show, "rise"), 0.24);
        gl.uniform1f(gl.getUniformLocation(show, "px"), 1 / canvas.height);
        gl.uniform3f(gl.getUniformLocation(show, "front"), 0.831, 0.882, 0.376); // lime
        gl.uniform3f(gl.getUniformLocation(show, "near"), 0.647, 0.58, 1.0); // violet glow
        gl.uniform3f(gl.getUniformLocation(show, "far"), 0.2, 0.13, 0.45); // deep indigo
        gl.uniform3f(gl.getUniformLocation(show, "lip"), 0.9, 0.95, 0.6); // pale lime
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        energy *= 0.965;
        if (force || energy > 0.002) raf = requestAnimationFrame(() => frame());
      };

      const onMove = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width,
          y = 1 - (e.clientY - r.top) / r.height;
        // faster strokes raise it more
        if (pointer.x >= 0)
          pointer.amount = Math.min(
            0.55,
            0.1 + Math.hypot((x - pointer.x) * aspect, y - pointer.y) * 9,
          );
        pointer.x = x;
        pointer.y = y;
        energy = 1;
        if (!raf) raf = requestAnimationFrame(() => frame());
      };
      const onLeave = () => (pointer.x = pointer.y = -1);
      img.onload = resize;
      if (img.complete) resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
      wrap.addEventListener("pointermove", onMove);
      wrap.addEventListener("pointerleave", onLeave);
      return () => {
        ro.disconnect();
        cancelAnimationFrame(raf);
        wrap.removeEventListener("pointermove", onMove);
        wrap.removeEventListener("pointerleave", onLeave);
        delete wrap.dataset.gl;
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      };
    });
  }, [src]);

  return (
    <div ref={wrapRef} className={styles.wrap}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the plain wordmark, under the WebGL one */}
      <img className={styles.img} src={src} alt={alt} />
      <canvas className={styles.canvas} aria-hidden="true" />
    </div>
  );
}
