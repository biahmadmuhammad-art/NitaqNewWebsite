import type Lenis from "lenis";

// One way to move the page from code: through Lenis when it's running (so the smooth scroll and
// ScrollTrigger stay in step), otherwise the browser's own smooth scroll.
let lenis: Lenis | null = null;

export function setLenis(instance: Lenis | null) {
  lenis = instance;
}

export function scrollToY(y: number, onComplete?: () => void) {
  if (lenis) {
    lenis.scrollTo(y, { duration: 1.2, onComplete: () => onComplete?.() });
    return;
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
  if (onComplete) window.setTimeout(onComplete, reduced ? 0 : 900);
}
