---
name: nitaq-seo
description: SEO rules to apply WHILE coding the Nitaq site — per-page metadata via pageMetadata(), canonical + hreflang for en/ar, sitemap registration, structured data (JSON-LD) by page type, heading/alt/link hygiene, and keeping animation from hurting crawlability or Core Web Vitals. Use whenever adding or changing a page, a section with headings/images/links, metadata, or structured data. For keyword research or a full audit, use marketing:seo-audit instead.
---

# SEO while building Nitaq

SEO here is part of the build, not an audit at the end. The infrastructure exists. Use it, don't rebuild it.

## What exists

| Piece | File | What it does |
|---|---|---|
| `SITE_URL` | `src/lib/seo.ts` | From `NEXT_PUBLIC_SITE_URL` (set it in Vercel when the domain is final). Canonicals and the sitemap are absolute because of it. |
| `PUBLIC_PATHS` | `src/lib/seo.ts` | The list of public pages (path without locale). **Sitemap + SEO tests read it.** |
| `pageMetadata(locale, path, {title, description})` | `src/lib/seo.ts` | Title, description, canonical, hreflang (`en`, `ar`, `x-default`→en), Open Graph, Twitter. |
| Title template | `[lang]/layout.tsx` | `"%s — Nitaq"`. Pages pass a short title, and the home page uses `title: { absolute }`. |
| `<JsonLd data={...}>` | `src/components/seo/JsonLd.tsx` | Typed with `schema-dts`, escapes `<`. Organization is already emitted site-wide from the layout. |
| `sitemap.ts`, `robots.ts` | `src/app/` | Sitemap with hreflang alternates. Robots disallows `/admin` (Payload) and `/api`. |
| `tests/seo.spec.ts` | | Per page × language: title length, description ≤160, canonical, 3 hreflang links, exactly one `h1`, no `<img>` without `alt`, valid JSON-LD; sitemap + robots contents. |

## Adding a page: checklist

1. Add its path to `PUBLIC_PATHS` (e.g. `"/services"`).
2. Export `generateMetadata` that returns `pageMetadata(lang, "/services", { title, description })`, with title and description written separately **per language**. Don't machine-translate the English. Arabic search phrasing differs.
3. Title ≤ 60 characters, description 120–160. Lead with what the page is, not the brand (the template appends it).
4. Exactly one `<h1>`. Headings nest without skipping levels. Every section a crawler should understand gets an `<h2>`.
5. `npm run test:seo`.

URLs: the same slug in both languages (`/en/services`, `/ar/services`) unless Ahmad decides on Arabic slugs. That keeps hreflang pairs trivial.

## Structured data by page type

Emit JSON-LD in the page (server component), never in a client component.

| Page | Schema |
|---|---|
| Every page | `Organization` (already in layout). Add `sameAs` social links there once Ahmad provides them. **Don't invent them.** |
| Home | `WebSite` |
| Service page | `Service` with `provider` → the Organization, `areaServed` |
| Case study / work | `CreativeWork` (or `Article` if written as one) |
| Blog article | `Article` (headline, datePublished, dateModified, author, image, inLanguage) + `BreadcrumbList` |
| Inner pages | `BreadcrumbList` |
| FAQ block | `FAQPage` only if the Q&A is visible on the page |

Only mark up what is visible on the page. Never add review stars, ratings or addresses that aren't real and shown.

## Content and markup hygiene

- Real text in HTML, server-rendered. Headlines split by SplitText stay readable because the split happens client-side after the HTML is served. Keep it that way: no text rendered only by JS, canvas, Lottie or SVG `<text>`.
- Images: `next/image`, `alt` written per language (from content, not a shared English string). Decorative images get `alt=""`. The LCP image gets `priority`, and nothing above the fold is lazy.
- Links: descriptive anchor text ("Our branding work", not "Read more"). Internal links use `next/link` with the current locale prefix.
- The language switcher already renders `hrefLang`. Keep `<html lang dir>` correct, which the layout does.
- Mark inline other-language fragments: `<span lang="en">Google Ads</span>` inside Arabic copy.

## Animation vs. SEO and Core Web Vitals

- **LCP:** don't hide the hero heading or image at `opacity: 0` waiting for an animation. Reveal with transform or clip-path, or keep any fade under ~300ms. The reduced-motion test in `tests/a11y.spec.ts` catches content left invisible.
- **CLS:** reserve space for everything that loads late: fonts (next/font already does this), Lottie and 3D canvases (fixed aspect-ratio box), images (width/height). SplitText with `autoSplit` must not change line height.
- **INP:** heavy libraries (three.js, the Lottie WASM player) load lazily via `next/dynamic` and never block the first interaction.
- Pinned scroll sections must not trap keyboard users or hide content from crawlers. The content exists in the DOM in reading order regardless of animation.

## Open Graph images

When the design system is ready, add `opengraph-image.tsx` under `[lang]/` using `ImageResponse` from `next/og`. Arabic text in it needs the Arabic font file loaded explicitly into `ImageResponse` (it doesn't inherit next/font). Until then pages share the default.

## Before calling a page done

`npm run test:seo`, then view source (`Ctrl+U`) on `/en/...` and `/ar/...`. The text, `<title>`, canonical and hreflang must all be in the raw HTML.
