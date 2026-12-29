"use client";

import { useEffect } from "react";

// Sections far from the screen stop their CSS animations (globals.css: [data-offscreen]). They
// used to keep ticking off screen (the hero's ornaments, Why's motes, the potion cards, Insights'
// runes, the marquee...). Every tick dirtied the page's styles, and each scroll position read by
// ScrollTrigger then recalculated about 36,000 elements: the stutter while scrolling. They resume
// a little before they come back into view.
export function OffscreenPause() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) delete el.dataset.offscreen;
          else el.dataset.offscreen = "";
        }
      },
      { rootMargin: "25% 0px" },
    );
    // every top-level section (a pinned one sits inside GSAP's pin-spacer), and the footer
    const sections = [...document.querySelectorAll<HTMLElement>("main section, main ~ footer")].filter((s) => !s.parentElement?.closest("section"));
    sections.forEach((s) => io.observe(s));
    return () => {
      io.disconnect();
      sections.forEach((s) => delete s.dataset.offscreen);
    };
  }, []);
  return null;
}
