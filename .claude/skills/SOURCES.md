# Where these skills come from

Every third-party file here was read in full before being added (2026-09-25). Nothing in them runs code on its own.

| Skills | Source | Commit / version | License | Local changes |
|---|---|---|---|---|
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-react`, `gsap-performance`, `gsap-utils` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) (official, GreenSock) | `aed9cfd` | MIT (`gsap-core/LICENSE`) | `gsap-scrolltrigger`: fixed the horizontal-scroll example (`Max.max` typo, pixels on `xPercent`, missing `scrub`). `gsap-frameworks` (Vue/Svelte) left out, as it's not used here. |
| `playwright-cli` | Bundled with `playwright-core` 1.63 (Microsoft; same skill as [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli) `74354ec`, pinned to the installed CLI version) | playwright 1.63.0 | Apache-2.0 | `allowed-tools` narrowed from `npx:*`/`npm:*` to `npx playwright cli:*`/`npx playwright test:*`; project note on invoking it via `npx playwright cli`. |
| `motion-design` | [LottieFiles/motion-design-skill](https://github.com/LottieFiles/motion-design-skill) (official, LottieFiles) | `f9a8a04` | MIT (`motion-design/LICENSE`) | none |
| `r3f-*` (11 skills) | [EnzeD/r3f-skills](https://github.com/EnzeD/r3f-skills) (community) | `4a11805` | none declared in the repo | none. Verified against fiber 9.7 / drei 10.7.8 / three r185; this project has fiber 9.8, drei 10.7.8, three r186. |
| `nitaq-motion`, `nitaq-seo`, `nitaq-section` | Written for this project | — | — | — |

To update a third-party skill: re-clone at a newer commit, **read the diff**, re-apply the local changes listed above, and update this table.
