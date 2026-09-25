---
name: nitaq-motion
description: How animation is wired in the Nitaq site — GSAP + Lenis setup, Arabic/RTL rules for SplitText, ScrambleText and horizontal scroll, Lottie (dotLottie) playback and scroll-scrubbing, SVG pipeline (svgo, DrawSVG, MorphSVG), and mounting React Three Fiber scenes in Next 16. Use for ANY animation, Lottie, SVG or 3D work in this repo, alongside the gsap-*, motion-design and r3f-* skills, which cover the libraries themselves.
---

# Motion in Nitaq

The library skills (`gsap-*`, `r3f-*`, `motion-design`) teach the APIs. This skill is the project layer on top:
where things live, what is already wired, and the rules that only matter because this site is bilingual.

## What is already wired — don't redo it

| Piece | Where | Notes |
|---|---|---|
| GSAP + plugins | `src/lib/gsap.ts` | ScrollTrigger, SplitText, ScrambleTextPlugin, useGSAP registered once. **Import gsap from `@/lib/gsap`, never from `"gsap"` directly.** Add new plugins (DrawSVGPlugin, MorphSVGPlugin, Flip…) to that file's `registerPlugin` call. |
| Smooth scroll | `src/components/providers/SmoothScroll.tsx` | Lenis driven by `gsap.ticker`, calls `ScrollTrigger.update` on scroll. Do **not** add ScrollSmoother or `scrollerProxy` — ScrollTrigger reads native scroll, Lenis keeps it smooth. Disabled under reduced motion. |
| Ease tokens | `globals.css` `--ease-out-expo`, `--ease-in-out-quart` | GSAP equivalents: `"expo.out"`, `"power4.inOut"`. Use these until the design system fixes a motion personality. |
| Reduced-motion test | `tests/a11y.spec.ts` | Fails if any heading/text/image is left at opacity < 0.1 under `prefers-reduced-motion`. |

## Component pattern

Markup stays in a Server Component; motion lives in a small client wrapper so the HTML (and the text crawlers read) is server-rendered.

```tsx
// src/components/sections/Hero/HeroMotion.tsx
"use client";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

export function HeroMotion({ children }: { children: React.ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add({ motion: "(prefers-reduced-motion: no-preference)" }, () => {
      gsap.from("[data-reveal]", { yPercent: 40, autoAlpha: 0, stagger: 0.08, ease: "expo.out", duration: 1 });
    });
    return () => mm.revert();
  }, { scope });
  return <div ref={scope}>{children}</div>;
}
```

- Target with `data-*` attributes inside the scope, not global class selectors.
- Everything goes through `gsap.matchMedia()` with a `prefers-reduced-motion: no-preference` condition, so the reduced state is simply "no tween": the server-rendered content stays as-is.
- Never hide content in CSS (`opacity: 0` in a stylesheet) waiting for JS. If JS fails or is slow, the section must still read correctly. `gsap.from()` inside `useGSAP` applies the start state before paint.
- **LCP:** the hero heading or hero image is usually the LCP element. Don't start it at `autoAlpha: 0` with a long duration. Animate it with transform or clip-path (`yPercent`, `clipPath: "inset(0 0 100% 0)"`), or keep the fade under ~300ms.

## Arabic and RTL — the rules the library skills don't know

`<html dir>` is `rtl` on `/ar`. Read direction with `document.documentElement.dir === "rtl"` inside the GSAP callback, never from a prop that might be stale.

**SplitText**
- **Never split Arabic into `chars`.** Arabic letters join. Wrapping each letter in its own element breaks the joining forms, so the word renders as disconnected isolated letters. On `ar`, split `words` or `lines` only; keep `chars` for English.
  ```ts
  const isAr = document.documentElement.lang === "ar";
  SplitText.create(el, { type: isAr ? "words,lines" : "chars,words,lines", mask: "lines", autoSplit: true,
    onSplit: (self) => gsap.from(isAr ? self.words : self.chars, { yPercent: 100, stagger: isAr ? 0.06 : 0.02 }) });
  ```
- Always `autoSplit: true` + animations created inside `onSplit`. The Arabic font (Readex Pro) loads with `display: swap`, and line breaks change when it arrives.
- Word order in `self.words` follows the DOM (logical order), which is right-to-left visually in Arabic. A stagger "from start" therefore already runs right→left. Don't reverse it.

**ScrambleText** (the "words turning into code" effect)
- Scramble characters in the target script: `chars: isAr ? "ابتثجحخدذرزسشصضطظعغفقكلمنهوي" : "01<>/{}[]#$"`. Latin glyphs scrambling inside an Arabic line cause bidi jumps.
- Give the element a fixed `inline-size` (or `min-inline-size` in `ch`) so the line doesn't reflow while characters change width.

**Horizontal movement**
- Anything that moves along x must flip in RTL. A fake horizontal scroll track that moves `x: -(scrollWidth - innerWidth)` in LTR moves `+(scrollWidth - innerWidth)` in RTL, because the overflow sits on the left.
  ```ts
  const dir = document.documentElement.dir === "rtl" ? 1 : -1;
  x: () => dir * Math.max(0, track.scrollWidth - window.innerWidth)
  ```
- Also flip entrance offsets (`x: 40` → `x: dir * -40`), marquee direction, cursor-follow offsets and `rotation` that implies direction.
- `xPercent`/`yPercent`, `scale`, `autoAlpha` and vertical motion need no flipping.
- The motion-design skill's "rightward = progression" becomes **leftward = progression** in Arabic.

## Lottie (dotLottie)

Package: `@lottiefiles/dotlottie-react` (0.19). Files go in `public/lottie/` as `.lottie` (preferred, compressed) or `.json`.

Scroll-scrubbed Lottie is already built: **`src/components/motion/ScrubLottie.tsx`**. Use it
(`<ScrubLottie src="/lottie/x.lottie" label="…" />`) rather than rewriting it. It binds after the player's
`load` event, maps ScrollTrigger progress to `setFrame`, cleans up, and shows the last frame under reduced motion.

- Time-based: `autoplay loop`. Hover: `onMouseEnter={() => player?.play()}` (the `playOnHover` prop is deprecated).
- Reduced motion: don't autoplay. Render a single meaningful frame (`player.setFrame(lastFrame)`).
- **No text inside Lottie files.** It can't be translated or read by search engines. Put text in HTML over the animation.
- Directional Lottie (arrows, paths moving right): mirror in RTL with `[dir="rtl"] .lottie-directional { transform: scaleX(-1); }`.
- Give every Lottie `role="img"` + `aria-label`, or `aria-hidden` if purely decorative.
- The player is WASM plus canvas. Don't put more than two or three on one screen, and lazy-mount below-the-fold ones.

## SVG

- Source SVGs go in `public/svg/`. Run `npm run svg:optimize` (svgo, multipass) before using them. `svgo.config.mjs` keeps `viewBox` and prefixes IDs so inlined SVGs don't collide.
- **Animated SVG must be inline** (a React component returning `<svg>`). An `<img src>` SVG can't be reached by GSAP. Static decorative SVG can stay as `<img>`/`next/image`.
- Stroke drawing: `DrawSVGPlugin` (needs `stroke` + `stroke-width` on the element). Shape morphs: `MorphSVGPlugin` (use `shapeIndex: "log"` once, then hard-code). Both are free and in `node_modules/gsap`. Register them in `src/lib/gsap.ts` first.
- Inline SVG icons that are directional flip in RTL with `[dir="rtl"] &{ transform: scaleX(-1) }`. Logos and non-directional icons never flip.
- `currentColor` for fills/strokes, so the SVG follows the token colours.

## 3D (React Three Fiber)

Stack: `three` 0.186, `@react-three/fiber` 9, `@react-three/drei` 10. The `r3f-*` skills cover scene code. Project rules:

- **Always load the Canvas client-only and lazily.** `next/dynamic(..., { ssr: false })` only works inside a Client Component in Next 16:
  ```tsx
  "use client";
  import dynamic from "next/dynamic";
  const Scene = dynamic(() => import("./Scene"), { ssr: false, loading: () => <ScenePoster /> });
  ```
  three.js is ~600KB. It must never be in the initial bundle of a page that doesn't show 3D above the fold.
- **Poster first.** Every scene has a static image (`next/image`) of the same size that renders on the server and stays under reduced motion, on low-end devices and before hydration. The poster is what search engines and the LCP measure see.
- **Stop rendering off-screen**: toggle `frameloop={inView ? "always" : "never"}` from an IntersectionObserver, or use `"demand"` for scenes that rest.
- `dpr={[1, 1.5]}`: never let phones render at DPR 3.
- Scroll-linked 3D: drive a ref'd value from ScrollTrigger (`onUpdate: st => progress.current = st.progress`) and read it in `useFrame`. Don't set React state per scroll tick.
- Models: `.glb` in `public/models/`, compressed (Draco or Meshopt), target < 1.5MB per model. Textures as KTX2 when large.
- Canvas is not accessible: put the meaning in HTML next to it, and give the canvas wrapper `aria-hidden="true"`.

## Verify (every motion change)

1. `npm test`: the reduced-motion and a11y specs must stay green.
2. Look at it in both languages and both widths: `npx playwright cli open http://localhost:3100/ar`, then resize to 390, or use the in-app browser.
3. For scroll effects, scrub slowly *and* fling fast. Pins must not jump. Check the step after the pinned section starts where it should.
4. Measure a reference before copying its motion (full-stack-web-designer → `references/extraction.md`): trigger, properties, distance, duration, easing, stagger. Write the numbers down, then build.
