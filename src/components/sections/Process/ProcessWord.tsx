"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { freshCanvas, whileNear } from "@/lib/whileNear";
import { FluidSmoke } from "../Hero/fluidSmoke";
import styles from "./process.module.css";

// The big word. As the section arrives it forms out of the hero's smoke: a violet-and-lime cloud
// in the shape of the word rises, and the word builds up beneath it, letter by letter from the
// bottom. It does it again each time you come back to the section from above. Then the light keeps
// running across its letters (CSS).
// Without the GPU smoke it simply fades in; with reduced motion it's just there.
export function ProcessWord({
  title,
  lang,
}: {
  title: string;
  lang: "en" | "ar";
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = ref.current!;
      if (prefersReducedMotion()) return;
      const word = root.querySelector<HTMLElement>("[data-word]")!;
      let canvas = root.querySelector<HTMLCanvasElement>("canvas")!;
      const phone = window.matchMedia("(max-width: 767px)").matches;
      // The smoke lives only while the word is near the screen (whileNear), a fresh canvas each time.
      let fluid: FluidSmoke | null = null;
      let gpu = true;
      const stopNear = whileNear(root, () => {
        canvas = freshCanvas(canvas); // always: a released canvas can't work again
        try {
          if (gpu) fluid = new FluidSmoke(canvas, phone ? 192 : 320);
        } catch {
          // No GPU smoke: hide the canvas (React owns it, so it stays in the DOM).
          gpu = false;
          canvas.hidden = true;
        }
        return () => {
          fluid?.destroy();
          fluid = null;
        };
      });
      gsap.set(word, { autoAlpha: 0 });

      const cast = () => {
        if (!fluid)
          return void gsap.to(word, {
            autoAlpha: 1,
            duration: 1.2,
            ease: "power2.out",
            overwrite: true,
          });
        if (fluid.busy) return;
        fluid.swap(
          word,
          word,
          lang === "ar",
          () => gsap.set(word, { autoAlpha: 0 }),
          () =>
            gsap.fromTo(
              word,
              { autoAlpha: 0 },
              { autoAlpha: 1, duration: 0.6, ease: "power1.inOut" },
            ),
        );
      };
      const tick = (_t: number, dtMs: number) => {
        if (fluid?.busy) fluid.step(dtMs / 1000);
      };
      gsap.ticker.add(tick);
      const st = ScrollTrigger.create({
        trigger: root.closest("section"),
        start: "top 35%",
        onEnter: () => document.fonts.ready.then(cast),
        onLeaveBack: () => gsap.set(word, { autoAlpha: 0 }), // ready to form again next time
      });
      return () => {
        stopNear();
        st.kill();
        gsap.ticker.remove(tick);
        canvas.hidden = false;
      };
    },
    { scope: ref, dependencies: [lang] },
  );

  // One span per word: on phones the title wraps, and the smoke draws each line where it is.
  const words = title.split(" ");
  return (
    <div ref={ref} className={styles.stage}>
      <canvas className={styles.smoke} aria-hidden="true" />
      <h2
        id="process-title"
        className={styles.word}
        data-text={title}
        data-word
      >
        {words.map((w, i) => (
          <span key={i} data-w>
            {w}
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </h2>
    </div>
  );
}
