"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import styles from "./intro.module.css";

// The site's intro (after origin.global), once per visit. Nitaq means scope, range: a lime ring
// draws itself in the middle of the dark (the ring of the logo's ق), its two dots drop onto it,
// then the rest of the name slides out from behind the ring as the scope widens; a thin ripple
// spreads from the ring and a spark glints over the dots (the one bit of magic, kept small), and
// the ring opens into a circle that lets you into the site. The logo stays small, to stay elegant.
// An inline script in the layout (INTRO_SCRIPT) decides before the first paint whether to play it
// (not with reduced motion, not twice in a session), so returning visitors never see a flash of it.

export const INTRO_SCRIPT = `try{if(!sessionStorage.getItem("nitaq-intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.intro="play"}}catch(e){}`;

// The ق's ring, as a stroke to draw: centre and radius from the wordmark's own geometry.
const Q = { cx: 1602.3, cy: 932.8, r: 142, w: 68 };

export function Intro() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current!;
    // Once only: in development React runs effects twice; the second run finds it already going.
    if (root.dataset.intro !== "play" || el.dataset.running) return;
    el.dataset.running = "true";
    try {
      sessionStorage.setItem("nitaq-intro", "1");
    } catch {}
    const ring = el.querySelector<SVGCircleElement>("[data-ring]")!;
    const q = el.querySelector("[data-q]")!;
    const dots = el.querySelectorAll("[data-dot]");
    const letters = el.querySelector("[data-letters]")!;
    const logo = el.querySelector("[data-logo]")!;
    const ripple = el.querySelector("[data-ripple]")!;
    const spark = el.querySelector("[data-spark]")!;
    const hole = { r: 0 };
    const tl = gsap.timeline({
      defaults: { ease: "power3.out" },
      onComplete: () => {
        delete root.dataset.intro;
        window.dispatchEvent(new Event("nitaq:intro-done"));
      },
    });
    tl.fromTo(
      ring,
      { strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 0.85, ease: "power2.inOut" },
    )
      .to(q, { opacity: 1, duration: 0.35 }, "-=0.15")
      .to(ring, { opacity: 0, duration: 0.35 }, "<")
      .fromTo(
        dots,
        { y: -260, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, stagger: 0.09, ease: "bounce.out" },
        "-=0.1",
      )
      .fromTo(
        letters,
        { x: 1300 },
        { x: 0, duration: 0.9, ease: "expo.out" },
        "-=0.15",
      ) // from wholly behind the ring
      .fromTo(
        ripple,
        { attr: { r: Q.r }, opacity: 0.7 },
        {
          attr: { r: Q.r * 3.2 },
          opacity: 0,
          duration: 1.1,
          ease: "power2.out",
        },
        "-=0.55",
      )
      .fromTo(
        spark,
        { scale: 0, rotation: -45, opacity: 0 },
        {
          scale: 1.9,
          rotation: 45,
          opacity: 1,
          duration: 0.4,
          ease: "back.out(2)",
        },
        "-=0.9",
      )
      .to(
        spark,
        {
          scale: 0,
          rotation: 135,
          opacity: 0,
          duration: 0.35,
          ease: "power2.in",
        },
        "+=0.05",
      )
      .to(
        logo,
        { scale: 0.92, opacity: 0, duration: 0.45, ease: "power2.in" },
        "+=0.1",
      )
      .to(
        hole,
        {
          r: 150,
          duration: 0.9,
          ease: "power2.in",
          onUpdate: () => el.style.setProperty("--hole", `${hole.r}vmax`),
        },
        "<0.15",
      );
    // A click or key skips it.
    const skip = () => tl.progress(1);
    window.addEventListener("keydown", skip, { once: true });
    el.addEventListener("pointerdown", skip, { once: true });
    // No cleanup that stops it: the layout never unmounts, and in development the effect's first
    // run is "cleaned up" at once — the intro must still play to the end.
  }, []);

  return (
    <div ref={ref} className={styles.intro} aria-hidden="true">
      <svg
        className={styles.logo}
        data-logo
        viewBox="85.75 533.11 1784.38 668.19"
      >
        <defs>
          {/* the letters emerge from behind the ring: shown only to its left */}
          <clipPath id="intro-left">
            <rect x="0" y="500" width={Q.cx - Q.r - Q.w / 2 + 6} height="760" />
          </clipPath>
        </defs>
        <g clipPath="url(#intro-left)">
          <g data-letters fill="#D4E160" transform="translate(1300 0)">
            <path d="M435.81,921.42c0-26.53-7.840-47.63-23.51-63.91-16.28-16.28-36.78-24.12-61.5-24.12s-45.82,7.84-61.5,24.12c-16.28,16.28-24.12,37.38-24.12,63.91v182.09h-87.43v-185.11c0-23.52,4.22-45.82,13.26-65.72,8.44-19.9,20.5-36.78,35.57-51.25,15.07-13.87,33.76-25.32,54.87-33.16s44.02-12.06,69.34-12.06,48.24,4.22,69.34,12.06,39.19,19.29,54.27,33.16c15.07,14.47,27.13,31.35,36.18,51.25,8.440,19.9,12.66,42.21,12.66,65.72v185.11h-87.43v-182.090Z" />
            <path d="M673.38,1103.51h-85.62v-341.27h85.62v341.27Z" />
            <path d="M598.01,638.38c9.04-9.04,19.9-13.27,32.56-13.27s23.51,4.22,32.56,13.27c9.04,9.04,13.27,19.29,13.27,31.96s-4.22,23.52-13.27,32.56c-9.04,9.04-19.9,13.87-32.56,13.87s-23.52-4.82-32.56-13.87c-9.04-9.04-13.26-19.9-13.26-32.56s4.22-22.91,13.26-31.96Z" />
            <path d="M843.41,1095.67c-21.1-7.84-39.79-18.69-54.87-32.56-15.07-13.87-27.13-30.15-35.57-49.44-9.04-18.69-13.26-39.79-13.26-62.1v-271.93h87.43v82.6h106.72v72.96h-106.72v109.74c0,12.66,2.41,23.52,6.63,33.77s9.65,19.29,17.49,27.13,16.88,13.26,27.13,17.49c10.25,4.22,21.1,6.63,33.76,6.63h29.54v77.18h-29.54c-24.72,0-47.63-3.62-68.74-11.46Z" />
            <path d="M1145.97,756.21c-97.51,0-176.55,79.04-176.55,176.55s79.04,176.54,176.55,176.54c40.77,0,78.31-13.82,108.19-37.03v30.32h68.35v-169.83c0-97.51-79.04-176.55-176.54-176.55ZM1145.970,1040.96c-59.76,0-108.2-48.45-108.2-108.2s48.44-108.2,108.2-108.2,108.19,48.44,108.19,108.2-48.44,108.2-108.19,108.2Z" />
          </g>
        </g>
        {/* a thin ripple that spreads once from the ring */}
        <circle
          data-ripple
          cx={Q.cx}
          cy={Q.cy}
          r={Q.r}
          fill="none"
          stroke="#D4E160"
          strokeWidth="6"
          opacity="0"
        />
        {/* the ق: first drawn as a ring, then the real letter (with its tail) takes over */}
        <circle
          data-ring
          cx={Q.cx}
          cy={Q.cy}
          r={Q.r}
          fill="none"
          stroke="#D4E160"
          strokeWidth={Q.w}
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset="1"
          transform={`rotate(-90 ${Q.cx} ${Q.cy})`}
        />
        <path
          data-q
          fill="#D4E160"
          opacity="0"
          d="M1355.1,1036.4v71.64s.15.38.15.38c.59-.23,60-22.35,104.5-22.35,44.5,0,90.56,15.58,91.02,15.75l.04-.13c16.18,4.91,33.33,7.57,51.09,7.61,97.37-.17,176.23-79.08,176.23-176.51,0-97.43-78.86-176.410-176.23-176.58-97.37.19-176.23,79.15-176.23,176.58,0,30.94,7.97,60,21.94,85.29-33.77,1.93-69.62,11.3-92.5,18.32ZM1602.21,1040.99h-1.4c-9.79-.06-19.24-1.45-28.24-3.94-1.05-.34-3.65-1.22-7.55-2.39-41.78-15.01-71.63-54.95-71.63-101.85,0-59.5,47.98-107.81,107.39-108.23h1.4c.27,0,.52,0,.78,0,59.12.75,106.83,48.91,106.83,108.23,0,29.86-12.12,56.9-31.7,76.48-19.29,19.27-45.8,31.3-75.13,31.68h-.75s0,.02,0,.02Z"
        />
        <path
          data-dot
          fill="#D4E160"
          opacity="0"
          d="M1533.01,638.38c9.04-9.04,19.9-13.27,32.56-13.27s23.51,4.22,32.56,13.27c9.04,9.04,13.27,19.29,13.27,31.96s-4.22,23.52-13.27,32.56c-9.04,9.040-19.9,13.87-32.56,13.87s-23.52-4.82-32.56-13.87c-9.04-9.04-13.26-19.9-13.26-32.56s4.22-22.91,13.26-31.96Z"
        />
        <path
          data-dot
          fill="#D4E160"
          opacity="0"
          d="M1635.01,638.38c9.04-9.04,19.9-13.27,32.56-13.27s23.51,4.22,32.56,13.27c9.04,9.04,13.27,19.29,13.27,31.96s-4.22,23.52-13.27,32.56c-9.04,9.04-19.9,13.87-32.56,13.87s-23.52-4.82-32.56-13.87c-9.04-9.04-13.26-19.9-13.26-32.56s4.22-22.91,13.26-31.96Z"
        />
        {/* the spark that glints over the dots: a four-pointed star */}
        <path
          data-spark
          fill="#f4ffb0"
          opacity="0"
          d="M1760,560 C1766,592 1776,602 1808,608 C1776,614 1766,624 1760,656 C1754,624 1744,614 1712,608 C1744,602 1754,592 1760,560 Z"
        />
      </svg>
    </div>
  );
}
