"use client";

import { useRef, useState } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import type { MindContent, ServiceItem } from "@/content/home";
import { scrollToY } from "@/lib/scroll";
import { bookArabic, bookLatin } from "../Why/bookFonts";
import { PotionFlask } from "./potion";
import styles from "./mind.module.css";

const SCRAMBLE_CHARS = { en: "{}[]/#01", ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي" };

// The magic formula (after origin.global's "we know what's on your mind": a shape forming out of
// glowing dust behind one centred line). The section holds still for a couple of scrolls while the
// scene opens from a rounded card on the page's own dark to the full width, and dust gathers into a
// potion flask; then the question and the wishes appear over it. Pick a wish and the potion boils,
// then its formula shows: the services we'd combine, a line on how, and a way to start.
// Top and bottom fade into the neighbouring sections' colour, so there's no seam.
export function Mind({
  lang,
  content,
  services,
}: {
  lang: "en" | "ar";
  content: MindContent;
  services: ServiceItem[];
}) {
  const { eyebrow, title, subtitle, prompt, spellLabel, cta, wishes } = content;
  const [chosen, setChosen] = useState(-1);
  const rootRef = useRef<HTMLElement>(null);
  const flaskRef = useRef<PotionFlask | null>(null);
  const serviceOf = Object.fromEntries(services.map((s) => [s.id, s]));

  useGSAP(
    () => {
      const root = rootRef.current!;
      const stage = root.querySelector<HTMLElement>("[data-stage]")!;
      const canvas = root.querySelector<HTMLCanvasElement>("canvas")!;
      const words = root.querySelectorAll<HTMLElement>("[data-in]");
      const reduced = prefersReducedMotion();
      const flask = new PotionFlask(
        canvas,
        window.matchMedia("(max-width: 767px)").matches ? 0.55 : 1,
      );
      flaskRef.current = flask;
      let visible = false;
      const tick = (_t: number, dtMs: number) => {
        if (visible && document.documentElement.dataset.motion !== "paused")
          flask.step(dtMs / 1000);
      };
      gsap.ticker.add(tick);
      const io = new IntersectionObserver(
        ([e]) => (visible = e.isIntersecting),
      );
      io.observe(root);
      if (reduced) {
        flask.progress = 1;
        root.style.setProperty("--open", "1");
      } else {
        root.dataset.live = "";
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: stage,
              start: "top top",
              end: "+=170%",
              pin: true,
              scrub: 0.7,
            },
          })
          .fromTo(root, { "--open": 0 }, { "--open": 1, duration: 1 }, 0) // the card opens out
          .fromTo(flask, { progress: 0 }, { progress: 1, duration: 1.3 }, 0.2) // the dust gathers
          .fromTo(
            words,
            { autoAlpha: 0, y: 24 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.5,
              stagger: 0.12,
              ease: "power2.out",
            },
            1.1,
          )
          .to({}, { duration: 0.3 });
      }
      return () => {
        gsap.ticker.remove(tick);
        io.disconnect();
        flask.destroy();
        flaskRef.current = null;
        delete root.dataset.live;
      };
    },
    { scope: rootRef, dependencies: [lang] },
  );

  const choose = (i: number) => {
    setChosen(i);
    flaskRef.current?.stir();
    if (prefersReducedMotion()) return;
    requestAnimationFrame(() => {
      const root = rootRef.current;
      if (!root) return;
      root
        .querySelectorAll<HTMLElement>("[data-spell]")
        .forEach((s, k) =>
          gsap.fromTo(
            s,
            { opacity: 0, y: 10 },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              delay: 0.25 + k * 0.08,
              ease: "power3.out",
            },
          ),
        );
      const answer = root.querySelector<HTMLElement>("[data-answer]");
      if (answer)
        gsap.fromTo(
          answer,
          { opacity: 0 },
          { opacity: 1, duration: 0.6, delay: 0.5 },
        );
      const label = root.querySelector<HTMLElement>("[data-spell-label]");
      if (label)
        gsap.to(label, {
          duration: 0.8,
          scrambleText: {
            text: spellLabel,
            chars: SCRAMBLE_CHARS[lang],
            speed: 0.5,
          },
        });
    });
  };

  const go = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.querySelector<HTMLElement>("#contact");
    if (!target) return;
    e.preventDefault();
    scrollToY(target.getBoundingClientRect().top + window.scrollY);
  };

  const pick = chosen >= 0 ? wishes[chosen] : null;
  return (
    <section
      ref={rootRef}
      className={`${styles.mind} ${bookLatin.variable} ${bookArabic.variable}`}
      aria-labelledby="mind-title"
    >
      <div className={styles.stage} data-stage>
        <div className={styles.box}>
          <canvas className={styles.flask} aria-hidden="true" />
          <div className={styles.content}>
            <p className={styles.eyebrow} data-in>
              {eyebrow}
            </p>
            <h2 id="mind-title" className={styles.title} data-in>
              {title}
            </h2>
            <p className={styles.subtitle} data-in>
              {subtitle}
            </p>
            <ul className={styles.wishes} aria-label={prompt} data-in>
              {wishes.map((w, i) => (
                <li key={w.wish}>
                  <button
                    type="button"
                    className={styles.wish}
                    aria-pressed={i === chosen}
                    onClick={() => choose(i)}
                  >
                    {w.wish}
                  </button>
                </li>
              ))}
            </ul>
            <div className={styles.answer} aria-live="polite" data-in>
              {pick ? (
                <>
                  <p className={styles.spellLabel} data-spell-label>
                    {spellLabel}
                  </p>
                  <ul className={styles.spell}>
                    {pick.spell.map((id, k) => (
                      <li key={id} data-spell>
                        {k > 0 && (
                          <span className={styles.plus} aria-hidden="true">
                            +
                          </span>
                        )}
                        <span className={styles.ingredient}>
                          <span className={styles.spellNumeral}>
                            {serviceOf[id]?.numeral}
                          </span>
                          {serviceOf[id]?.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className={styles.answerText} data-answer>
                    {pick.answer}
                  </p>
                  <a className={styles.cta} href="#contact" onClick={go}>
                    {cta} <span aria-hidden="true">→</span>
                  </a>
                </>
              ) : (
                <p className={styles.prompt}>
                  <span aria-hidden="true">✦</span> {prompt}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
