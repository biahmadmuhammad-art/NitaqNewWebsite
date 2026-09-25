---
name: nitaq-section
description: The workflow for building one section of the Nitaq website from Ahmad's spec — gather the brief, measure the reference, build it as a self-contained bilingual block (future Payload block), wire motion and SEO, and verify in both languages with Playwright. Use whenever Ahmad describes a new section or asks to change one.
---

# Building a Nitaq section

Ahmad specifies the site **one section at a time**. The design system is extracted *after* all sections exist, so don't impose one early. Do use the foundation tokens and add new tokens rather than inline values.

## 1. Brief (before any code)

Confirm you have:
- **Content in both languages.** If Ahmad gives only English, write the Arabic yourself and flag it for his review. Don't leave Arabic as a copy of the English.
- **The effect.** If he names a reference (often from `Website Inspiration.xlsx`), open it and *measure* it. Use the extraction protocol in the global `full-stack-web-designer` skill (`references/extraction.md`), driving the browser with `playwright-cli` or the in-app browser. Write down trigger, properties, distances, durations, easing and stagger before building. Borrow the pattern, never the markup or assets.
- **Media** (images, video, Lottie, 3D model). If missing, use a clearly-marked placeholder of the right aspect ratio.

## 2. Structure: a block with props

```
src/components/sections/<Name>/
  <Name>.tsx          server component: semantic markup, receives props only
  <Name>Motion.tsx    "use client" wrapper for GSAP (only if the section animates)
  <name>.module.css   or Tailwind classes, using the tokens only
src/content/<page>.ts  Record<Locale, { <name>: <Name>Props }>, the content per language
```

- Props in, markup out. No fetching inside the section. When Payload lands, a block's fields become exactly these props, so name props the way an editor would ("headline", "ctaLabel", "items").
- Semantic landmarks and heading levels decided now (see nitaq-seo).
- Logical CSS only (`ms-`, `pe-`, `start-`, `text-start`, `inset-inline-*`). No `left`/`right`.
- Four states on every interactive element: rest, hover, `:focus-visible`, active.

## 3. Motion

Follow **nitaq-motion** (project rules and the Arabic/RTL traps), plus the library skills: `gsap-scrolltrigger`, `gsap-react`, `gsap-plugins` for SplitText/ScrambleText/DrawSVG, `r3f-*` for 3D, `motion-design` for timing, easing and choreography choices.

## 4. SEO

Follow **nitaq-seo**: headings, alt text per language, structured data if the section introduces a new content type.

## 5. Verify: render it, don't reason about it

1. `npm run typecheck` and `npm test`. All green, both desktop and mobile projects.
2. `npm run shots`. Open the `.shots/*.png` for **en and ar at 390, 768 and 1440** and actually look at them: overflow, alignment, Arabic line height, mirrored arrows, text escaping containers.
3. Drive the motion live: `npx playwright cli open http://localhost:3100/en` (or the in-app browser), scroll through slowly and quickly, hover the interactive parts, then repeat on `/ar`. Check `npx playwright cli console` for errors.
4. Reduced motion: `npx playwright cli run-code "async page => page.emulateMedia({ reducedMotion: 'reduce' })"` and reload. The section must be complete and readable, with nothing stuck invisible.
5. Keyboard: Tab through the section. Focus is visible and the order follows reading order in both directions.

Report what you verified and what you couldn't. Never say "done" from reading the code.

## 6. After the section

- Remove any part of the temporary shell (`.shell*` styles, placeholder copy) that the section replaces.
- If you introduced a new value (colour, radius, duration), it goes in `globals.css` `@theme` as a token, and you mention it. The eventual design-system pass will consolidate these.
