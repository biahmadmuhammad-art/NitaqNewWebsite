"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, SplitText, useGSAP } from "@/lib/gsap";
import { HERO_PAUSE_EVENT } from "./HeroPauseButton";
import styles from "./hero.module.css";

type Props = { id: string; lead: string; struck: string; roles: string[]; headline: string; lang: "en" | "ar" };

// Mirrors --color-lime / --color-violet-glow / --color-paper (GSAP tweens need literal values).
const LIME = "#d4e160";
const VIOLET = "#a594ff";
const PAPER = "#ffffff";
const SPARKS = 12;

// "We are ~~wizards~~", then the real job titles take turns: letters rise in one by one, a
// violet-then-lime spell light runs across the word as it lands and throws off sparkles, and it
// leaves upward for the next. Screen readers and crawlers get `headline` instead.
export function HeroHeadline({ id, lead, struck, roles, headline, lang }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    (_ctx, contextSafe) => {
      const h1 = ref.current!;
      const sparks = gsap.utils.toArray<HTMLElement>("[data-spark]", h1);
      const wrap = h1.querySelector<HTMLElement>("[data-roles-wrap]")!;
      const line = h1.querySelector<HTMLElement>("[data-strike]")!;
      const words = gsap.utils.toArray<HTMLElement>("[data-role]", h1);
      const reduced = prefersReducedMotion();
      const HOLD = 2.1;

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
        // No travel, no split: a slow crossfade between whole words.
        words.forEach((word, i) => {
          const nextWord = words[(i + 1) % words.length];
          const at = i * (HOLD + 0.8);
          cycle.to(word, { autoAlpha: 0, duration: 0.5 }, at + HOLD).to(nextWord, { autoAlpha: 1, duration: 0.5 }, at + HOLD + 0.3);
        });
        gsap.delayedCall(2, start);
      } else {
        // Arabic letters join, so Arabic splits by word; English by letter.
        const parts = words.map((w) => {
          const split = SplitText.create(w, { type: lang === "ar" ? "words" : "chars" });
          return lang === "ar" ? split.words : split.chars;
        });
        // Sparkles scattered over the word's width, drifting up and spinning out.
        const burst = contextSafe!((i: number) => {
          const box = wrap.getBoundingClientRect();
          const word = words[i].getBoundingClientRect();
          sparks.forEach((s, k) => {
            const x = word.left - box.left + Math.random() * word.width;
            const y = word.top - box.top + word.height * (0.2 + Math.random() * 0.6);
            gsap.fromTo(
              s,
              { x, y, scale: 0, rotation: 0, autoAlpha: 1, color: k % 2 ? LIME : VIOLET },
              {
                y: y - 30 - Math.random() * 50,
                x: x + (Math.random() - 0.5) * 40,
                rotation: 90 + Math.random() * 90,
                keyframes: { scale: [0, 1.3, 0], ease: "none" },
                duration: 0.8 + Math.random() * 0.5,
                delay: Math.random() * 0.35,
                ease: "power2.out",
                overwrite: true,
              },
            );
          });
        });
        const enter = (i: number) =>
          gsap
            .timeline()
            .set(words[i], { autoAlpha: 1 })
            .fromTo(parts[i], { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: "expo.out", stagger: 0.035 })
            .to(
              parts[i],
              {
                keyframes: [
                  { color: VIOLET, textShadow: `0 0 32px ${VIOLET}`, duration: 0.16 },
                  { color: LIME, textShadow: `0 0 28px ${LIME}`, duration: 0.18 },
                  { color: PAPER, textShadow: "0 0 0px rgba(212,225,96,0)", duration: 0.5 },
                ],
                stagger: 0.04,
                ease: "power1.out",
              },
              0.3,
            )
            .add(() => burst(i), 0.4);
        const leave = (i: number) =>
          gsap
            .timeline()
            .to(parts[i], { yPercent: -110, duration: 0.5, ease: "power3.in", stagger: 0.02 })
            .set(words[i], { autoAlpha: 0 });

        // Intro: strike "wizards", then the first title spells in.
        gsap
          .timeline({ delay: 0.3 })
          .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "expo.inOut" })
          .add(enter(0), "-=0.15")
          .add(start, "+=0.2");

        words.forEach((_, i) => {
          const at = i * (HOLD + 0.9);
          cycle.add(leave(i), at + HOLD).add(enter((i + 1) % words.length), at + HOLD + 0.35);
        });
      }

      const section = h1.closest("section")!;
      const onPause = (e: Event) => {
        paused = (e as CustomEvent<{ paused: boolean }>).detail.paused;
        if (paused) cycle.pause();
        else if (started) cycle.resume();
      };
      section.addEventListener(HERO_PAUSE_EVENT, onPause);
      return () => section.removeEventListener(HERO_PAUSE_EVENT, onPause);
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
      <span className={styles.rolesWrap} data-roles-wrap aria-hidden="true">
        <span className={styles.roles}>
          {roles.map((r) => (
            <span key={r} className={styles.role} data-role>
              {r}
            </span>
          ))}
        </span>
        {Array.from({ length: SPARKS }, (_, k) => (
          <span key={k} className={styles.spark} data-spark>
            ✦
          </span>
        ))}
      </span>
    </h1>
  );
}
