@AGENTS.md

# Nitaq website

- Stack: Next.js 16 (App Router) + Tailwind 4 + GSAP (`@/lib/gsap`, plugins registered once) + Lenis. Payload CMS gets added later inside this app as the dashboard (`src/app/(payload)`, `/admin`).
- Languages: `en` (primary, default) and `ar`, built together. Routes live under `src/app/(frontend)/[lang]`; `src/proxy.ts` redirects unprefixed URLs (cookie → Accept-Language → en). English wordmark in both languages.
- Workflow: sections are specified one at a time by Ahmad. Build each as a self-contained block (it becomes a Payload block). The design system is extracted after all sections exist — until then, only foundation tokens in `globals.css`; add a token instead of inlining a value.
- Always: logical CSS properties (RTL), four interaction states, `prefers-reduced-motion`, no letter-spacing on Arabic.
- Brief and references: `Website Inspiration.xlsx`, `nitaq-reference-sites.xlsx`, `nitaq-logo/README.md` (colour contrast rules).

## Project skills (`.claude/skills/`, provenance in `SOURCES.md`)

- Start here: `nitaq-section` (how a section gets built and verified), `nitaq-motion` (GSAP/Lenis wiring, Arabic/RTL animation rules, Lottie, SVG, 3D mounting), `nitaq-seo` (metadata, hreflang, JSON-LD, CWV while coding).
- Libraries: `gsap-*` (official GreenSock), `motion-design` (LottieFiles), `r3f-*` (React Three Fiber), `playwright-cli` (run as `npx playwright cli ...`).
- Commands: `npm test` (smoke + SEO + a11y/reduced-motion, desktop + mobile), `npm run test:seo`, `npm run shots` (screenshots en/ar × 390/768/1440 into `.shots/`), `npm run svg:optimize`, `npm run typecheck`.

## Generated assets (regenerate, don't hand-edit)
- Hero portraits: `scripts/make-depth.py` (Depth Anything V2) → `scripts/make-matte.py` (BiRefNet) → `scripts/make-hero-assets.py`, which crops each character tight to the figure and writes `public/hero/*` (incl. `-hit.png` hover masks) and `heroAssets.ts`.
- Service icons: real 3D models in `scripts/service-icons/scene.js` (three.js), each with an `animate(t)` loop, rendered offline by `node scripts/render-service-icons.mjs [id ...]` → `public/services/<id>.webp` (still, the poster frame) + `<id>-anim.webp` (a 28-frame strip the front card steps through with CSS) + `serviceIcons.ts`. The site ships images, not a 3D engine. Changing the frame count means changing `steps(28, …)` in services.module.css.
- Work screenshots (PLACEHOLDER): `node scripts/make-work-mockups.mjs` draws four invented brands' full-length sites → `public/work/<id>-site.webp` (1280 wide, any height). Replace with real full-page screenshots under the same names and delete the script; the copy and numbers in `content/home.ts` → `work` are placeholders too.
