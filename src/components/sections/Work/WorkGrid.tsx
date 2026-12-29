"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import type { ServiceItem, WorkContent } from "@/content/home";
import { freshCanvas, whileNear } from "@/lib/whileNear";
import { asset } from "@/lib/assets";
import { ScryScreen } from "./scryScreen";
import styles from "./work.module.css";

const SCRAMBLE_CHARS = { en: "{}[]/#01", ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي" };
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
const EXPLORE = 7; // seconds to scroll through a whole page

// The project cards: tall screens, service tags on top, client and title at the bottom. Each
// screen is a scrying glass onto the site we built (ScryScreen).
// - Mouse: hover a card and a ripple spreads from the pointer while the site starts scrolling
//   inside it, so you look through the whole page; leave and it glides back to the top. Click to
//   send another ripple. The card leans a little toward the pointer.
// - Touch: tap a card to look inside (tap again to stop).
// Without WebGL the plain screenshot scrolls the same way; with reduced motion it stays still.
export function WorkGrid({
  lang,
  content,
  services,
  header,
}: {
  lang: "en" | "ar";
  content: WorkContent;
  services: ServiceItem[];
  header: React.ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const serviceOf = Object.fromEntries(services.map((s) => [s.id, s]));

  useGSAP(
    () => {
      const root = rootRef.current!;
      const reduced = prefersReducedMotion();
      if (reduced) return;
      const cards = Array.from(
        root.querySelectorAll<HTMLElement>("[data-work-card]"),
      );
      const screens = cards.map((c) =>
        c.querySelector<HTMLElement>("[data-screen]")!,
      );
      const metrics = cards.map((c) =>
        c.querySelector<HTMLElement>("[data-metric]")!,
      );
      const hoverMode = window.matchMedia(HOVER_QUERY).matches;
      const glass: (ScryScreen | null)[] = cards.map(() => null);
      const state = cards.map(() => ({ scroll: 0, stir: 0 }));
      const exploring = cards.map(() => false);
      const cleanups: (() => void)[] = [];
      const on = <K extends keyof HTMLElementEventMap>(
        el: HTMLElement,
        type: K,
        fn: (e: HTMLElementEventMap[K]) => void,
      ) => {
        el.addEventListener(type, fn as EventListener);
        cleanups.push(() => el.removeEventListener(type, fn as EventListener));
      };
      const at = (e: PointerEvent, i: number): [number, number] => {
        const r = screens[i].getBoundingClientRect();
        return [
          (e.clientX - r.left) / r.width,
          1 - (e.clientY - r.top) / r.height,
        ];
      };

      // Draw the glass that's moving; the plain image follows the same scroll without WebGL.
      const tick = (_t: number, dtMs: number) =>
        cards.forEach((c, i) => {
          const g = glass[i];
          if (g) {
            g.scroll = state[i].scroll;
            g.stir = state[i].stir;
            if (exploring[i] || g.busy || gsap.isTweening(state[i]))
              g.render(dtMs / 1000);
          } else
            c.style.setProperty(
              "--scroll",
              `${(state[i].scroll * 100).toFixed(2)}%`,
            );
        });
      gsap.ticker.add(tick);
      cleanups.push(() => gsap.ticker.remove(tick));

      const explore = (i: number, go: boolean, from?: [number, number]) => {
        if (exploring[i] === go) return;
        exploring[i] = go;
        cards[i].dataset.exploring = String(go);
        if (from) glass[i]?.ripple(from[0], from[1]);
        const left = go ? 1 - state[i].scroll : state[i].scroll;
        gsap.to(state[i], {
          scroll: go ? 1 : 0,
          duration: go ? EXPLORE * left : 1.2,
          ease: go ? "sine.inOut" : "power3.inOut",
          overwrite: true,
        });
        gsap.to(state[i], {
          stir: go ? 1 : 0,
          duration: 0.8,
          overwrite: false,
        });
        if (go)
          gsap.to(metrics[i], {
            duration: 0.9,
            scrambleText: {
              text: content.items[i].metric,
              chars: SCRAMBLE_CHARS[lang],
              speed: 0.5,
            },
          });
      };

      // ---- WebGL, only while the section is close (whileNear) ----------------------------------------
      let gen = 0;
      cleanups.push(
        whileNear(root, () => {
          const mine = ++gen;
          cards.forEach(async (card, i) => {
            try {
              const canvas = freshCanvas(card.querySelector("canvas")!); // a released canvas can't work again
              const g = new ScryScreen(canvas);
              g.focus = content.items[i].focus;
              await g.load(asset(`/work/${content.items[i].id}-site.webp`));
              if (!root.isConnected || mine !== gen) return g.destroy();
              glass[i] = g;
              card.dataset.gl = "on";
            } catch {
              card.dataset.gl = "off";
            }
          });
          return () => {
            gen++;
            glass.forEach((g, i) => {
              g?.destroy();
              glass[i] = null;
              cards[i].dataset.gl = "off";
            });
          };
        }),
      );

      // ---- interaction ----------------------------------------------------------------------------
      screens.forEach((s, i) => {
        if (hoverMode) {
          on(s, "pointerenter", (e) => explore(i, true, at(e, i)));
          on(s, "pointerleave", (e) => {
            glass[i]?.ripple(...at(e, i));
            explore(i, false);
          });
          on(s, "click", (e) => glass[i]?.ripple(...at(e, i)));
        } else {
          on(s, "click", (e) => explore(i, !exploring[i], at(e, i)));
        }
      });
      if (hoverMode) {
        // A slight lean toward the pointer (≤ 3° / 2°), eased like the hero's portraits.
        screens.forEach((s, i) => {
          const card = cards[i];
          const rx = gsap.quickTo(card, "rotationX", {
            duration: 0.8,
            ease: "power3",
          });
          const ry = gsap.quickTo(card, "rotationY", {
            duration: 0.8,
            ease: "power3",
          });
          gsap.set(card, { transformPerspective: 1200 });
          on(s, "pointermove", (e) => {
            const r = s.getBoundingClientRect();
            ry(((e.clientX - r.left) / r.width - 0.5) * 6);
            rx(-((e.clientY - r.top) / r.height - 0.5) * 4);
          });
          on(s, "pointerleave", () => {
            rx(0);
            ry(0);
          });
          cleanups.push(() => gsap.set(card, { clearProps: "transform" }));
        });
      }

      // ---- entrance: each screen opens like a portal as it scrolls in -----------------------------
      cards.forEach((c) =>
        gsap.fromTo(
          c.querySelector("[data-screen]"),
          // Explicit end values: tweening to "none" reads as brightness(0) and fades to black.
          {
            clipPath: "inset(45% 45% 45% 45% round 24px)",
            filter: "blur(10px) brightness(1.8)",
          },
          {
            clipPath: "inset(0% 0% 0% 0% round 12px)",
            filter: "blur(0px) brightness(1)",
            duration: 1.1,
            ease: "expo.out",
            clearProps: "clipPath,filter",
            scrollTrigger: { trigger: c, start: "top 85%", once: true },
          },
        ),
      );
      cards.forEach((c) =>
        gsap.from(c.querySelectorAll("[data-reveal]"), {
          y: 24,
          opacity: 0,
          duration: 0.8,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: { trigger: c, start: "top 75%", once: true },
        }),
      );
      return () => cleanups.forEach((fn) => fn());
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className={styles.grid}>
      {header}
      {content.items.map((item) => (
        <article
          key={item.id}
          className={styles.card}
          data-work-card
          style={{ "--focus": `${item.focus * 100}%` } as React.CSSProperties}
        >
          <div className={styles.screen} data-screen data-cursor="wand">
            <Image
              className={styles.img}
              src={asset(`/work/${item.id}-site.webp`)}
              alt={item.alt}
              fill
              sizes="(min-width: 1000px) 33vw, (min-width: 620px) 50vw, 100vw"
            />
            <canvas className={styles.canvas} aria-hidden="true" />
            <span className={styles.scrim} aria-hidden="true" />
          </div>
          {/* Over the screen; clicks and hovers pass through to it. */}
          <div className={styles.overlay}>
            <ul className={styles.tags} data-reveal>
              {item.services.map((id) => (
                <li key={id}>{serviceOf[id]?.name}</li>
              ))}
            </ul>
            <div className={styles.caption} data-reveal>
              <h3 className={styles.cardTitle}>
                <span className={styles.client}>{item.client}</span>
                <span>{item.title}</span>
              </h3>
              <p className={styles.metric}>
                <strong data-metric>{item.metric}</strong>{" "}
                <span>{item.metricLabel}</span>
                <span className={styles.year}>{item.year}</span>
              </p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
