"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { Ribbons } from "../Why/ribbons";
import styles from "./contact.module.css";

// The spellbook's glowing ribbons, rising from the foot of the call to talk: behind the heading,
// only while it's on screen and motion isn't paused.
export function ContactRibbons() {
  const ref = useRef<HTMLCanvasElement>(null);

  useGSAP(() => {
    if (prefersReducedMotion()) return;
    const canvas = ref.current!;
    const rib = new Ribbons(canvas);
    const aim = () => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      // two narrow bands low at the sides, so the ribbons frame the words instead of crossing them
      rib.pages = [
        { x0: w * 0.03, x1: w * 0.16, y0: h * 0.78, y1: h * 0.95 },
        { x0: w * 0.84, x1: w * 0.97, y0: h * 0.78, y1: h * 0.95 },
      ];
    };
    aim();
    let visible = false;
    const tick = (_t: number, dtMs: number) => {
      if (visible && document.documentElement.dataset.motion !== "paused")
        rib.step(dtMs / 1000);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) rib.clear();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(aim);
    ro.observe(canvas);
    gsap.ticker.add(tick);
    return () => {
      io.disconnect();
      ro.disconnect();
      gsap.ticker.remove(tick);
      rib.destroy();
    };
  });

  return <canvas ref={ref} className={styles.ribbons} aria-hidden="true" />;
}
