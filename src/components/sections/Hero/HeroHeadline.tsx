"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { HERO_PAUSE_EVENT } from "./HeroPauseButton";
import { freshCanvas, whileNear } from "@/lib/whileNear";
import { FluidSmoke } from "./fluidSmoke";
import { SmokeText, SWAP_DURATION } from "./smokeText";
import styles from "./hero.module.css";

type Props = {
  id: string;
  lead: string;
  struck: string;
  roles: string[];
  headline: string;
  lang: "en" | "ar";
};

const HOLD = 2.4; // seconds each title stays

// "We are ~~wizards~~", then the real job titles take turns: each outgoing title goes up in
// violet-and-lime smoke — a real GPU fluid simulation (fluidSmoke.ts) — and the next one emerges
// through it. Devices that can't run the simulation get the canvas powder version (smokeText.ts).
// Screen readers and crawlers get `headline` instead.
export function HeroHeadline({
  id,
  lead,
  struck,
  roles,
  headline,
  lang,
}: Props) {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const h1 = ref.current!;
      const line = h1.querySelector<HTMLElement>("[data-strike]")!;
      const canvas = h1.querySelector<HTMLCanvasElement>("[data-smoke]")!;
      const words = gsap.utils.toArray<HTMLElement>("[data-role]", h1);
      const reduced = prefersReducedMotion();
      const section = h1.closest("section")!;
      const cleanups: (() => void)[] = [];

      gsap.set(words, { autoAlpha: 0 });
      gsap.set(words[0], { autoAlpha: 1 });

      const cycle = gsap.timeline({ repeat: -1, paused: true });
      // The rotation starts after the intro, unless the visitor already pressed pause.
      let paused = false;
      let started = false;
      const start = () => {
        started = true;
        if (!paused) cycle.play();
      };

      if (reduced) {
        // No smoke, no travel: a slow crossfade between whole words.
        words.forEach((word, i) => {
          const nextWord = words[(i + 1) % words.length];
          const at = i * (HOLD + 0.8);
          cycle
            .to(word, { autoAlpha: 0, duration: 0.5 }, at + HOLD)
            .to(nextWord, { autoAlpha: 1, duration: 0.5 }, at + HOLD + 0.3);
        });
        gsap.delayedCall(2, start);
      } else {
        const phone = window.matchMedia("(max-width: 767px)").matches;
        const rtl = lang === "ar";
        // Dev-only: ?heroSmoke=fluid forces the simulation even on software WebGL (headless review).
        const forceFluid =
          process.env.NODE_ENV !== "production" &&
          new URLSearchParams(location.search).get("heroSmoke") === "fluid";

        let fluid: FluidSmoke | null = null;
        let powder: SmokeText | null = null;
        // Always a fresh canvas: a released one (Strict Mode's first mount, or the hero's last
        // visit) can never give a working context again.
        let smokeCanvas = freshCanvas(canvas);
        try {
          fluid = new FluidSmoke(smokeCanvas, phone ? 192 : 320, forceFluid);
          // The GPU smoke works here. It's kept only while the hero is near the screen (whileNear).
          let first = true;
          cleanups.push(
            whileNear(section, () => {
              if (!first) {
                smokeCanvas = freshCanvas(smokeCanvas);
                try {
                  fluid = new FluidSmoke(
                    smokeCanvas,
                    phone ? 192 : 320,
                    forceFluid,
                  );
                } catch {
                  fluid = null;
                }
              }
              first = false;
              return () => {
                fluid?.destroy();
                fluid = null;
              };
            }),
            () => fluid?.destroy(),
          );
        } catch {
          // A canvas that already took a WebGL context can't give a 2D one: use a fresh copy.
          powder = new SmokeText(freshCanvas(smokeCanvas), phone ? 1100 : 2600);
        }
        const tick = (_t: number, deltaMs: number) => {
          const dt = deltaMs / 1000;
          if (fluid?.busy) fluid.step(dt);
          if (powder?.busy) powder.step(dt);
        };
        gsap.ticker.add(tick);
        cleanups.push(() => gsap.ticker.remove(tick));

        const swap = (i: number) => {
          const from = words[i];
          const to = words[(i + 1) % words.length];
          if (fluid) {
            // The word goes up in smoke; the next one forms out of it, then the real text takes over.
            fluid.swap(
              from,
              to,
              rtl,
              () => gsap.to(from, { autoAlpha: 0, duration: 0.18 }),
              () =>
                gsap.fromTo(
                  to,
                  { autoAlpha: 0 },
                  { autoAlpha: 1, duration: 0.45, ease: "power1.inOut" },
                ),
            );
          } else if (powder) {
            powder.swap(
              from,
              to,
              rtl,
              () => gsap.set(from, { autoAlpha: 0 }),
              () =>
                gsap.fromTo(
                  to,
                  { autoAlpha: 0 },
                  { autoAlpha: 1, duration: 0.35, ease: "power1.out" },
                ),
            );
          } else {
            // the smoke is asleep while the hero is off screen: just change the word
            gsap.set(from, { autoAlpha: 0 });
            gsap.set(to, { autoAlpha: 1 });
          }
        };
        const period =
          HOLD + (fluid ? (fluid as FluidSmoke).duration : SWAP_DURATION);
        words.forEach((_, i) => cycle.call(swap, [i], i * period + HOLD));
        cycle.to({}, { duration: 0 }, words.length * period); // loop length

        // Intro: strike "wizards"; the powder needs the web font in place before it samples.
        gsap
          .timeline({ delay: 0.3 })
          .fromTo(
            line,
            { scaleX: 0 },
            { scaleX: 1, duration: 0.7, ease: "expo.inOut" },
          )
          .add(() => {
            document.fonts.ready.then(start);
          }, "+=0.1");
      }

      const onPause = (e: Event) => {
        paused = (e as CustomEvent<{ paused: boolean }>).detail.paused;
        if (paused) cycle.pause();
        else if (started) cycle.resume();
      };
      section.addEventListener(HERO_PAUSE_EVENT, onPause);
      return () => {
        section.removeEventListener(HERO_PAUSE_EVENT, onPause);
        cleanups.forEach((c) => c());
      };
    },
    { scope: ref },
  );

  return (
    <h1 ref={ref} id={id} className={styles.headline}>
      <span className="sr-only">{headline}</span>
      <span className={styles.lead} aria-hidden="true">
        {lead}{" "}
        <span className={styles.struck}>
          {struck}
          <span className={styles.strikeLine} data-strike />
        </span>
      </span>
      <span className={styles.rolesWrap} aria-hidden="true">
        <span className={styles.roles}>
          {roles.map((r) => (
            <span key={r} className={styles.role} data-role>
              {r}
            </span>
          ))}
        </span>
        <canvas className={styles.smoke} data-smoke />
      </span>
    </h1>
  );
}
