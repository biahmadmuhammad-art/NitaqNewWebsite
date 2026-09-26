"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import type { ServiceItem, WorkContent } from "@/content/home";
import { MagicPortrait } from "../Hero/magicPortrait";
import styles from "./work.module.css";

const SCRAMBLE_CHARS = { en: "{}[]/#01", ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي" };
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";

// The project cards: tall images, service tags on top, client and title at the bottom. Each
// shows the client's old site until the spell (the hero's shader, same burning front) turns it
// into the one we built.
// - Every project casts its own spell as it scrolls into view, so the section settles on the new
//   sites (and scrolling back up past it lets it replay).
// - Mouse: hover a card to see the old site again, from where the pointer entered; leave and the
//   spell comes back. The card leans a little toward the pointer.
// - Everywhere: click / tap / Enter toggles (the image is a button with aria-pressed).
// Without WebGL (or with reduced motion) the two screenshots crossfade instead.
export function WorkGrid({ lang, content, services, header }: { lang: "en" | "ar"; content: WorkContent; services: ServiceItem[]; header: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const serviceOf = Object.fromEntries(services.map((s) => [s.id, s]));

  useGSAP(
    () => {
      const root = rootRef.current!;
      const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-work-card]"));
      const frames = cards.map((c) => c.querySelector<HTMLButtonElement>("[data-frame]")!);
      const screens = cards.map((c) => c.querySelector<HTMLElement>("[data-screen]")!);
      const states = cards.map((c) => c.querySelector<HTMLElement>("[data-state]")!);
      const metrics = cards.map((c) => c.querySelector<HTMLElement>("[data-metric]")!);
      const reduced = prefersReducedMotion();
      const hoverMode = window.matchMedia(HOVER_QUERY).matches;
      const portraits: (MagicPortrait | null)[] = cards.map(() => null);
      const progress = cards.map(() => ({ v: 1 }));
      const dirty = cards.map(() => false);
      const after = cards.map(() => true); // the markup starts on the new site
      const hovered = cards.map(() => false);
      const cleanups: (() => void)[] = [];
      const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void) => {
        el.addEventListener(type, fn as EventListener);
        cleanups.push(() => el.removeEventListener(type, fn as EventListener));
      };
      const originFrom = (e: PointerEvent, i: number): [number, number] => {
        const r = screens[i].getBoundingClientRect();
        return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
      };

      const tick = (_t: number, deltaMs: number) =>
        portraits.forEach((p, i) => {
          if (p && dirty[i]) {
            p.render(deltaMs / 1000);
            dirty[i] = false;
          }
        });
      gsap.ticker.add(tick);
      cleanups.push(() => gsap.ticker.remove(tick));

      const scramble = (el: HTMLElement, text: string) => {
        if (reduced) el.textContent = text;
        else gsap.to(el, { duration: 0.9, scrambleText: { text, chars: SCRAMBLE_CHARS[lang], speed: 0.5 }, overwrite: true });
      };

      const imgs = cards.map((c) => [c.querySelector("[data-img=before]")!, c.querySelector("[data-img=after]")!]);
      const setLook = (i: number, toAfter: boolean, origin: [number, number] = [0.5, 0.5], instant = false) => {
        if (after[i] === toAfter) return;
        after[i] = toAfter;
        cards[i].dataset.look = toAfter ? "after" : "before";
        frames[i].setAttribute("aria-pressed", String(toAfter));
        imgs[i][0].setAttribute("aria-hidden", String(toAfter)); // the look not shown is an alternate
        imgs[i][1].setAttribute("aria-hidden", String(!toAfter));
        if (portraits[i]) portraits[i]!.origin = origin;
        if (instant) {
          progress[i].v = toAfter ? 1 : 0;
          states[i].textContent = toAfter ? content.after : content.before;
          return;
        }
        gsap.to(progress[i], {
          v: toAfter ? 1 : 0,
          duration: reduced ? 0 : toAfter ? 2.4 : 1, // flat screenshots have no depth to slow the front: give it time
          ease: toAfter ? "power1.inOut" : "power2.inOut",
          overwrite: true,
          onUpdate: () => {
            if (portraits[i]) {
              portraits[i]!.progress = progress[i].v;
              dirty[i] = true;
            }
          },
        });
        scramble(states[i], toAfter ? content.after : content.before);
        if (toAfter) scramble(metrics[i], content.items[i].metric);
      };

      // The markup (what crawlers, no-JS and reduced-motion visitors get) shows the new sites. With
      // motion allowed, cards not yet on screen go back to the old site so they can cast on arrival.
      if (!reduced)
        cards.forEach((c, i) => {
          if (c.getBoundingClientRect().top > window.innerHeight * 0.45) setLook(i, false, undefined, true);
        });

      // ---- WebGL, once the section is close ---------------------------------------------------
      if (!reduced) {
        const io = new IntersectionObserver(
          (entries) => {
            if (!entries.some((e) => e.isIntersecting)) return;
            io.disconnect();
            cards.forEach(async (card, i) => {
              const id = content.items[i].id;
              try {
                const p = new MagicPortrait(
                  card.querySelector("canvas")!,
                  () => {
                    portraits[i] = null;
                    card.dataset.gl = "off";
                  },
                  () => (dirty[i] = true),
                );
                p.cover = content.items[i].focus; // crop the screenshots to the card's shape (before they upload)
                p.charge = 0.22; // light web pages: a hint of the glow, not a white-out
                await p.load({ base: `/work/${id}-before.webp`, wizard: `/work/${id}-after.webp`, depthBase: "/work/depth.png", depthWizard: "/work/depth.png" });
                if (!root.isConnected) return p.destroy();
                p.progress = progress[i].v;
                portraits[i] = p;
                dirty[i] = true;
                card.dataset.gl = "on";
                cleanups.push(() => p.destroy());
              } catch {
                card.dataset.gl = "off";
              }
            });
          },
          { rootMargin: "100% 0px" },
        );
        io.observe(root);
        cleanups.push(() => io.disconnect());
      }

      // ---- interaction --------------------------------------------------------------------------
      frames.forEach((f, i) => on(f, "click", () => setLook(i, !after[i])));
      // Cast on arrival; reset once the card is back below the viewport, so it can play again.
      if (!reduced)
        cards.forEach((c, i) => {
          const io = new IntersectionObserver(
            ([entry]) => {
              if (entry.isIntersecting) gsap.delayedCall(0.35, () => !hovered[i] && setLook(i, true, [0.5, 0.6]));
              else if (entry.boundingClientRect.top > 0) setLook(i, false);
            },
            { threshold: 0.55 },
          );
          io.observe(screens[i]);
          cleanups.push(() => io.disconnect());
        });
      if (hoverMode) {
        frames.forEach((f, i) => {
          on(f, "pointerenter", (e) => {
            hovered[i] = true;
            setLook(i, false, originFrom(e, i));
          });
          on(f, "pointerleave", (e) => {
            hovered[i] = false;
            setLook(i, true, originFrom(e, i));
          });
          on(f, "pointermove", (e) => {
            const p = portraits[i];
            if (p && progress[i].v > 0 && progress[i].v < 1) p.origin = originFrom(e, i);
          });
        });
        if (!reduced) {
          // A slight lean toward the pointer (≤ 3° / 2°), eased like the hero's portraits.
          frames.forEach((f) => {
            const rx = gsap.quickTo(f, "rotationX", { duration: 0.8, ease: "power3" });
            const ry = gsap.quickTo(f, "rotationY", { duration: 0.8, ease: "power3" });
            gsap.set(f, { transformPerspective: 1200 });
            on(f, "pointermove", (e) => {
              const r = f.getBoundingClientRect();
              ry(((e.clientX - r.left) / r.width - 0.5) * 6);
              rx(-((e.clientY - r.top) / r.height - 0.5) * 4);
            });
            on(f, "pointerleave", () => {
              rx(0);
              ry(0);
            });
            cleanups.push(() => gsap.set(f, { clearProps: "transform" }));
          });
        }
      }

      // ---- entrance: each frame opens like a portal as it scrolls in ------------------------------
      if (!reduced) {
        cards.forEach((c) =>
          gsap.fromTo(
            c.querySelector("[data-frame]"),
            // Explicit end values: tweening to "none" reads as brightness(0) and fades to black.
            { clipPath: "inset(45% 45% 45% 45% round 24px)", filter: "blur(10px) brightness(1.8)" },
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
      }
      return () => cleanups.forEach((fn) => fn());
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className={styles.grid}>
      {header}
      {content.items.map((item) => (
        <article key={item.id} className={styles.card} data-work-card data-look="after" style={{ "--focus": `${item.focus * 100}%` } as React.CSSProperties}>
          <button type="button" className={styles.frame} data-frame data-cursor="wand" aria-pressed="true" aria-label={content.toggleLabel.replace("{client}", item.client)}>
            <span className={styles.screen} data-screen>
              <Image className={styles.imgBefore} data-img="before" aria-hidden="true" src={`/work/${item.id}-before.webp`} alt={item.beforeAlt} fill sizes="(min-width: 900px) 66vw, 100vw" />
              <Image className={styles.imgAfter} data-img="after" src={`/work/${item.id}-after.webp`} alt={item.alt} fill sizes="(min-width: 900px) 66vw, 100vw" />
              <canvas className={styles.canvas} aria-hidden="true" />
              <span className={styles.scrim} aria-hidden="true" />
            </span>
          </button>
          {/* Over the image, but clicks and hovers pass through to it. */}
          <div className={styles.overlay}>
            <ul className={styles.tags} data-reveal>
              {item.services.map((id) => (
                <li key={id}>{serviceOf[id]?.name}</li>
              ))}
            </ul>
            <span className={styles.state} data-state aria-hidden="true">
              {content.after}
            </span>
            <div className={styles.caption} data-reveal>
              <h3 className={styles.cardTitle}>
                <span className={styles.client}>{item.client}</span>
                <span>{item.title}</span>
              </h3>
              <p className={styles.metric}>
                <strong data-metric>{item.metric}</strong> <span>{item.metricLabel}</span>
                <span className={styles.year}>{item.year}</span>
              </p>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
