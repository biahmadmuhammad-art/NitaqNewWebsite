"use client";

import { useId, useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { HERO_PAUSE_EVENT } from "./HeroPauseButton";
import styles from "./hero.module.css";

type Props = { items: string[]; variant: "a" | "b"; lang: "en" | "ar" };

// A fabric strip: the band and its text share one SVG path, so when the pointer rests on the
// strip the path lifts in a soft bump and the text rides over it; on leave it wobbles flat.
const H = 180; // svg height: the band plus room for the bump
const CY = H / 2;
const X0 = -200;
const X1 = 4200; // wider than any screen once rotated
const STEP = 16;
const BUMP_SIGMA = 150; // bump width (px)
const BUMP_LIFT = 30; // bump height (px)
const SEP = "  ✦  ";

function pathFor(amp: number, cx: number) {
  let d = "";
  for (let x = X0; x <= X1; x += STEP) {
    const y = CY - amp * Math.exp(-((x - cx) ** 2) / (2 * BUMP_SIGMA ** 2));
    d += `${x === X0 ? "M" : "L"}${x} ${y.toFixed(2)}`;
  }
  return d;
}

export function HeroMarquee({ items, variant, lang }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const pathId = `mq-${useId().replace(/:/g, "")}`;
  const unit = items.join(SEP) + SEP;
  const text = unit.repeat(8);

  useGSAP(
    () => {
      const svg = ref.current!;
      const path = svg.querySelector("path")!;
      const textPath = svg.querySelector("textPath")!;
      const probe = svg.querySelector<SVGTextElement>("[data-probe]")!;
      const section = svg.closest("section")!;
      if (prefersReducedMotion()) return;

      // Marquee: slide the text along the path by exactly one repeat, forever.
      const period = probe.getComputedTextLength();
      const rtl = lang === "ar";
      const loop = gsap.fromTo(
        textPath,
        { attr: { startOffset: rtl ? -period : 0 } },
        {
          attr: { startOffset: rtl ? 0 : -period },
          duration: period / (variant === "a" ? 55 : 42),
          ease: "none",
          repeat: -1,
        },
      );

      // Fabric bump.
      const bump = { amp: 0, x: 0 };
      const draw = () => path.setAttribute("d", pathFor(bump.amp, bump.x));
      const toX = gsap.quickTo(bump, "x", {
        duration: 0.45,
        ease: "power3",
        onUpdate: draw,
      });
      let lifted = false;
      const onMove = (e: PointerEvent) => {
        const ctm = svg.getScreenCTM();
        if (!ctm) return;
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
          ctm.inverse(),
        );
        const over = Math.abs(p.y - CY) < 60;
        if (over) {
          if (!lifted) bump.x = p.x;
          toX(p.x);
        }
        if (over !== lifted) {
          lifted = over;
          gsap.to(
            bump,
            over
              ? {
                  amp: BUMP_LIFT,
                  duration: 0.6,
                  ease: "power3.out",
                  overwrite: "auto",
                  onUpdate: draw,
                }
              : {
                  amp: 0,
                  duration: 1.4,
                  ease: "elastic.out(1, 0.3)",
                  overwrite: "auto",
                  onUpdate: draw,
                },
          );
        }
      };
      section.addEventListener("pointermove", onMove);

      // Stop when paused or off-screen.
      let paused = false;
      let inView = true;
      const sync = () => (paused || !inView ? loop.pause() : loop.resume());
      const onPause = (e: Event) => {
        paused = (e as CustomEvent<{ paused: boolean }>).detail.paused;
        sync();
      };
      section.addEventListener(HERO_PAUSE_EVENT, onPause);
      const io = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        sync();
      });
      io.observe(section);

      return () => {
        section.removeEventListener("pointermove", onMove);
        section.removeEventListener(HERO_PAUSE_EVENT, onPause);
        io.disconnect();
      };
    },
    { scope: ref },
  );

  return (
    <svg
      ref={ref}
      className={`${styles.mq} ${variant === "a" ? styles.mqA : styles.mqB}`}
      height={H}
      aria-hidden="true"
    >
      <defs>
        <path id={pathId} d={pathFor(0, 0)} />
      </defs>
      <use href={`#${pathId}`} className={styles.mqBand} />
      <text
        className={styles.mqText}
        direction="ltr"
        dominantBaseline="central"
      >
        <textPath href={`#${pathId}`} startOffset="0">
          {text}
        </textPath>
      </text>
      {/* Measures one repeat so the loop is seamless. */}
      <text
        data-probe
        className={styles.mqText}
        direction="ltr"
        x={-9999}
        y={-9999}
      >
        {unit}
      </text>
    </svg>
  );
}
