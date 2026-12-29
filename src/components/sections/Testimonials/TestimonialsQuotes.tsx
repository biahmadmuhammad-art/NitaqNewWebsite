"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import type { TestimonialsContent } from "@/content/home";
import { freshCanvas, whileNear } from "@/lib/whileNear";
import { FluidSmoke } from "../Hero/fluidSmoke";
import styles from "./testimonials.module.css";

const HOLD = 7; // seconds each quote stays

// The quotes, stacked in one place; one shows at a time. Every quote is in the page (for search
// engines and screen readers the others are simply hidden).
// - Every few seconds, or on the arrows, the quote goes up in smoke and the next forms out of it
//   (FluidSmoke, word by word so a quote can wrap over lines); the name under it crossfades.
// - It waits while the pointer or focus is on the section, while it's off screen, and while the
//   site's motion is paused. Without the GPU smoke, or with reduced motion, quotes crossfade.
export function TestimonialsQuotes({
  lang,
  content,
  header,
}: {
  lang: "en" | "ar";
  content: TestimonialsContent;
  header: React.ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const goRef = useRef<(dir: 1 | -1) => void>(() => {});
  const n = content.items.length;

  useGSAP(
    () => {
      const root = rootRef.current!;
      const reduced = prefersReducedMotion();
      const quotes = Array.from(
        root.querySelectorAll<HTMLElement>("[data-quote]"),
      );
      const texts = quotes.map((q) =>
        q.querySelector<HTMLElement>("[data-text]")!,
      );
      const whos = quotes.map((q) =>
        q.querySelector<HTMLElement>("[data-who]")!,
      );
      const counter = root.querySelector<HTMLElement>("[data-counter]")!;
      const bar = root.querySelector<HTMLElement>("[data-progress]")!;
      let canvas = root.querySelector<HTMLCanvasElement>("canvas")!;
      let current = 0;
      // The smoke lives only while the section is near the screen (whileNear), a fresh canvas each time.
      let fluid: FluidSmoke | null = null;
      let gpu = !reduced;
      const stopNear = whileNear(root, () => {
        if (gpu) canvas = freshCanvas(canvas); // always: a released canvas can't work again
        try {
          if (gpu)
            fluid = new FluidSmoke(
              canvas,
              window.matchMedia("(max-width: 767px)").matches ? 192 : 320,
            );
        } catch {
          gpu = false;
          canvas.hidden = true; // React owns it: hide, don't remove
        }
        return () => {
          fluid?.destroy();
          fluid = null;
        };
      });
      const tick = (_t: number, dtMs: number) => {
        if (fluid?.busy) fluid.step(dtMs / 1000);
      };
      gsap.ticker.add(tick);

      const mark = (i: number) =>
        quotes.forEach((q, k) => {
          q.dataset.on = String(k === i);
          q.setAttribute("aria-hidden", String(k !== i));
        });
      const count = (i: number) =>
        (counter.textContent = `${String(i + 1).padStart(2, "0")} / ${String(n).padStart(2, "0")}`);

      const show = (to: number) => {
        if (to === current || fluid?.busy) return;
        const from = current;
        current = to;
        count(to); // the number changes at once, not when the smoke has cleared
        const outWho = whos[from],
          inWho = whos[to];
        gsap.to(outWho, { autoAlpha: 0, duration: 0.4 });
        const finish = () => {
          mark(to);
          gsap.set([texts[from], outWho], { clearProps: "opacity,visibility" });
        };
        if (fluid) {
          gsap.set([texts[to], inWho], { autoAlpha: 0 });
          quotes[to].dataset.on = "true"; // laid out and visible (its words still transparent) for the smoke to read
          fluid.swap(
            texts[from],
            texts[to],
            lang === "ar",
            () => gsap.to(texts[from], { autoAlpha: 0, duration: 0.18 }),
            () => {
              gsap.to(texts[to], {
                autoAlpha: 1,
                duration: 0.5,
                ease: "power1.inOut",
              });
              gsap.to(inWho, {
                autoAlpha: 1,
                duration: 0.6,
                delay: 0.15,
                onComplete: () =>
                  gsap.set([texts[to], inWho], {
                    clearProps: "opacity,visibility",
                  }),
              });
              finish();
            },
          );
        } else {
          quotes[to].dataset.on = "true";
          gsap.fromTo(
            [texts[to], inWho],
            { autoAlpha: 0 },
            {
              autoAlpha: 1,
              duration: 0.7,
              delay: 0.3,
              onComplete: () =>
                gsap.set([texts[to], inWho], {
                  clearProps: "opacity,visibility",
                }),
            },
          );
          gsap.to(texts[from], {
            autoAlpha: 0,
            duration: 0.4,
            onComplete: finish,
          });
        }
        restart();
      };
      goRef.current = (dir) => show((current + dir + n) % n);

      // ---- autoplay, with a progress line --------------------------------------------------------
      const progress = { p: 0 };
      const timer = gsap.to(progress, {
        p: 1,
        duration: HOLD,
        ease: "none",
        paused: true,
        onUpdate: () => bar.style.setProperty("--p", progress.p.toFixed(4)),
        onComplete: () => show((current + 1) % n),
      });
      const restart = () => {
        progress.p = 0;
        timer.restart();
        sync();
      };
      let held = false,
        visible = false;
      const sync = () => {
        const run =
          !reduced &&
          visible &&
          !held &&
          document.documentElement.dataset.motion !== "paused";
        if (run) timer.resume();
        else timer.pause();
      };
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        sync();
      });
      io.observe(root);
      const hold = () => {
        held = true;
        sync();
      };
      const release = () => {
        held = false;
        sync();
      };
      root.addEventListener("pointerenter", hold);
      root.addEventListener("pointerleave", release);
      root.addEventListener("focusin", hold);
      root.addEventListener("focusout", release);
      const mo = new MutationObserver(sync);
      mo.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-motion"],
      });
      if (!reduced) restart();

      return () => {
        stopNear();
        io.disconnect();
        mo.disconnect();
        gsap.ticker.remove(tick);
        root.removeEventListener("pointerenter", hold);
        root.removeEventListener("pointerleave", release);
        root.removeEventListener("focusin", hold);
        root.removeEventListener("focusout", release);
        canvas.hidden = false;
      };
    },
    { scope: rootRef, dependencies: [lang] },
  );

  return (
    <div ref={rootRef} className={styles.body}>
      <div className={styles.side}>
        {header}
        <div className={styles.controls}>
          <span className={styles.counter} data-counter aria-hidden="true">
            01 / {String(n).padStart(2, "0")}
          </span>
          <span className={styles.progress} data-progress aria-hidden="true" />
          <button
            type="button"
            className={styles.arrow}
            aria-label={content.prev}
            onClick={() => goRef.current(-1)}
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            className={styles.arrow}
            aria-label={content.next}
            onClick={() => goRef.current(1)}
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      <div className={styles.stage}>
        <canvas className={styles.smoke} aria-hidden="true" />
        <span className={styles.mark} aria-hidden="true">
          “
        </span>
        <div className={styles.quotes}>
          {content.items.map((t, i) => (
            <blockquote
              key={i}
              className={styles.quote}
              data-quote
              data-on={i === 0}
              aria-hidden={i !== 0}
            >
              {/* One span per word: the smoke draws each word where it sits, however the quote wraps. */}
              <p className={styles.text} data-text>
                {t.quote.split(" ").map((w, k, all) => (
                  <span key={k} data-w>
                    {w}
                    {k < all.length - 1 ? " " : ""}
                  </span>
                ))}
              </p>
              <footer className={styles.who} data-who>
                <span className={styles.avatar} aria-hidden="true">
                  {t.name.charAt(0)}
                </span>
                <span>
                  <cite className={styles.name}>{t.name}</cite>
                  <span className={styles.role}>
                    {t.role}, {t.client}
                  </span>
                </span>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </div>
  );
}
