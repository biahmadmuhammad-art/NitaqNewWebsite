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
