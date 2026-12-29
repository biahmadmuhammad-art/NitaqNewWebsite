"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import type { ServiceItem } from "@/content/home";
import { asset } from "@/lib/assets";
import { ServiceBackdrop, ServiceSuit } from "./serviceArt";
import { SERVICE_ICONS } from "./serviceIcons";
import styles from "./services.module.css";

const SCRAMBLE_CHARS = { en: "{}[]/#01", ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي" };

// A deck of tarot cards in the services' order, fanned around the one you're on: that card in
// the middle, the three before it on one side and the three after on the other, in steps, so the
// deck's thickness shows on both sides. The order wraps around (after the last comes the first),
// so both sides are always full.
// - Hover, focus or tap a service in the list to bring its card to the front.
// - Drag the front card sideways to reach the next (or previous) service, or click a card behind.
// - The front card turns toward the pointer; inside it, the 3D-rendered symbol floats on its own
//   layer above the card's art, so they move at different depths — all within the card.
export function ServicesDeck({
  items,
  lang,
  header,
}: {
  items: ServiceItem[];
  lang: "en" | "ar";
  header: React.ReactNode;
}) {
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const selectRef = useRef<(i: number) => void>(() => {});
  const scrambleRef = useRef<(el: HTMLElement, text: string) => void>(() => {});

  useGSAP(
    (_ctx, contextSafe) => {
      const root = rootRef.current!;
      const deck = root.querySelector<HTMLElement>("[data-deck]")!;
      const cards = Array.from(
        root.querySelectorAll<HTMLElement>("[data-card]"),
      );
      const inners = cards.map((c) =>
        c.querySelector<HTMLElement>("[data-inner]")!,
      );
      const reduced = prefersReducedMotion();
      const dir = lang === "ar" ? -1 : 1; // "after" lies toward the reading direction
      const n = cards.length;
      let current = -1;

      // Card i's step from the front card a, wrapping around: −3…3 for seven cards.
      const half = Math.floor(n / 2);
      const stepOf = (i: number, a: number) =>
        ((((i - a) % n) + n + half) % n) - half;
      const X = [0, 30, 52, 72],
        R = [0, 5, 9, 13],
        S = [1, 0.9, 0.82, 0.75],
        Y = [0, 3, 6, 10];
      const place = (d: number) => {
        const k = Math.min(Math.abs(d), 3);
        const s = Math.sign(d) * dir;
        return {
          x: 0,
          xPercent: s * X[k],
          yPercent: Y[k],
          rotation: s * R[k],
          scale: S[k],
        };
      };
      const steps = cards.map(() => 0);
      const layout = (a: number, dur: number) =>
        cards.forEach((c, i) => {
          const d = stepOf(i, a);
          const k = Math.abs(d);
          const wrapped = Math.abs(d - steps[i]) > half; // jumps to the other end of the fan
          steps[i] = d;
          c.dataset.on = String(k === 0);
          c.dataset.depth = String(Math.min(k, 3));
          gsap.set(c, { zIndex: 50 - k });
          if (wrapped && dur) {
            // Don't sweep across the whole deck: fade out at one end, in at the other.
            gsap.killTweensOf(c);
            gsap
              .timeline()
              .to(c, { autoAlpha: 0, duration: 0.18 * dur })
              .set(c, place(d))
              .to(c, { autoAlpha: 1, duration: 0.35 * dur });
          } else {
            gsap.to(c, {
              ...place(d),
              autoAlpha: 1,
              duration: 0.65 * dur,
              ease: "power3.out",
              overwrite: true,
            });
          }
        });

      scrambleRef.current = (el, text) => {
        if (reduced) return;
        gsap.to(el, {
          duration: 0.8,
          scrambleText: { text, chars: SCRAMBLE_CHARS[lang], speed: 0.5 },
          overwrite: true,
        });
      };

      const pull = contextSafe!((i: number) => {
        if (i === current) return;
        if (current >= 0)
          gsap.to(inners[current], {
            rotationX: 0,
            rotationY: 0,
            duration: 0.4,
            overwrite: true,
          });
        current = i;
        layout(i, reduced ? 0 : 1);
        // The front card's symbol comes alive: its animation strip loads now (only for cards that
        // are brought forward) and takes over from the still once it's ready.
        const anim = cards[i].querySelector<HTMLImageElement>("[data-anim]");
        if (anim && !reduced && !anim.getAttribute("src")) {
          anim.addEventListener(
            "load",
            () => (cards[i].dataset.anim = "ready"),
            { once: true },
          );
          anim.src = anim.dataset.anim!;
        }
        const title = cards[i].querySelector<HTMLElement>("[data-title]");
        if (title) scrambleRef.current(title, items[i].card);
      });
      const select = (i: number) => {
        setActive(i);
        pull(i);
      };
      selectRef.current = select;
      cards.forEach((c, i) => {
        steps[i] = stepOf(i, 0);
        gsap.set(c, { ...place(steps[i]), zIndex: 50 - Math.abs(steps[i]) });
      });
      pull(0);

      const offs: (() => void)[] = [];
      const on = <K extends keyof HTMLElementEventMap>(
        el: HTMLElement,
        type: K,
        fn: (e: HTMLElementEventMap[K]) => void,
      ) => {
        el.addEventListener(type, fn as EventListener);
        offs.push(() => el.removeEventListener(type, fn as EventListener));
      };

      // ---- drag the front card: far or fast enough → the next / previous service -------------
      let drag: { id: number; x0: number; t0: number; dx: number } | null =
        null;
      let justDragged = false;
      on(deck, "pointerdown", (e) => {
        const card = (e.target as Element).closest<HTMLElement>("[data-card]");
        if (!card || cards.indexOf(card) !== current || e.button !== 0) return;
        drag = { id: e.pointerId, x0: e.clientX, t0: performance.now(), dx: 0 };
        card.setPointerCapture(e.pointerId);
        gsap.to(inners[current], {
          rotationX: 0,
          rotationY: 0,
          duration: 0.3,
          overwrite: true,
        });
      });
      on(deck, "pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x0;
        drag.dx = dx;
        if (Math.abs(dx) > 6) deck.dataset.dragging = "true";
        gsap.to(cards[current], {
          x: dx,
          rotation: dx * 0.04,
          duration: 0.2,
          ease: "power2.out",
          overwrite: true,
        });
      });
      const release = (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return;
        const { dx, t0 } = drag;
        drag = null;
        justDragged = deck.dataset.dragging === "true";
        delete deck.dataset.dragging;
        const speed = Math.abs(dx) / Math.max(performance.now() - t0, 1); // px per ms
        const far =
          Math.abs(dx) > cards[current].offsetWidth * 0.22 ||
          (speed > 0.6 && Math.abs(dx) > 24);
        const next = (current + (far ? (dx < 0 ? 1 : -1) * dir : 0) + n) % n;
        if (next !== current) select(next);
        else layout(current, reduced ? 0 : 1); // snap back
      };
      on(deck, "pointerup", release);
      on(deck, "pointercancel", release);

      // A card behind the front one: click to bring it forward (not after a drag).
      cards.forEach((c, i) =>
        on(c, "click", () => {
          if (justDragged) return void (justDragged = false);
          if (i !== current) select(i);
        }),
      );

      // ---- the front card turns toward the pointer; its layers move at different depths -----
      if (!reduced) {
        on(deck, "pointermove", (e) => {
          if (drag || current < 0 || e.pointerType !== "mouse") return;
          const r = cards[current].getBoundingClientRect();
          const x =
            Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) - 0.5;
          const y =
            Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) - 0.5;
          gsap.to(inners[current], {
            rotationY: x * 14,
            rotationX: -y * 10,
            duration: 0.7,
            ease: "power3",
            overwrite: "auto",
          });
          inners[current].style.setProperty("--px", x.toFixed(3));
          inners[current].style.setProperty("--py", y.toFixed(3));
        });
        on(deck, "pointerleave", () => {
          if (current < 0) return;
          gsap.to(inners[current], {
            rotationX: 0,
            rotationY: 0,
            duration: 0.8,
            ease: "power3",
            overwrite: "auto",
          });
          inners[current].style.setProperty("--px", "0");
          inners[current].style.setProperty("--py", "0");
        });
      }
      return () => offs.forEach((off) => off());
    },
    { scope: rootRef },
  );

  const choose = (i: number, nameEl?: HTMLElement | null) => {
    selectRef.current(i);
    if (nameEl) scrambleRef.current(nameEl, items[i].name);
  };

  return (
    <div ref={rootRef} className={styles.body}>
      <div className={styles.deck} data-deck aria-hidden="true">
        {items.map((s) => (
          <div key={s.id} className={styles.card} data-card data-on="false">
            <div className={styles.inner} data-inner>
              <div className={styles.face}>
                <div className={styles.backLayer}>
                  <ServiceBackdrop id={s.id} />
                </div>
                <div className={styles.iconLayer}>
                  <span className={styles.iconShadow} />
                  <Image
                    className={styles.icon}
                    src={asset(`/services/${s.id}.webp`)}
                    width={SERVICE_ICONS[s.id].w}
                    height={SERVICE_ICONS[s.id].h}
                    sizes="(max-width: 900px) 40vw, 320px"
                    alt=""
                    draggable={false}
                  />
                  {/* The animation: an animated WebP of the same frames, same box as the still. */}
                  {/* eslint-disable-next-line @next/next/no-img-element -- an animated WebP, loaded only when its card comes forward */}
                  <img
                    className={styles.iconAnim}
                    data-anim={asset(`/services/${s.id}-anim.webp`)}
                    width={SERVICE_ICONS[s.id].w}
                    height={SERVICE_ICONS[s.id].h}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    // the still's proportions, so the frames line up over it exactly
                    style={{
                      aspectRatio: `${SERVICE_ICONS[s.id].w} / ${SERVICE_ICONS[s.id].h}`,
                    }}
                  />
                  <span className={styles.dust}>
                    {Array.from({ length: 8 }, (_, i) => (
                      <i key={i} style={{ "--i": i } as React.CSSProperties} />
                    ))}
                  </span>
                </div>
                {(["tl", "tr", "bl", "br"] as const).map((corner) => (
                  <span
                    key={corner}
                    className={`${styles.index} ${styles[corner]}`}
                  >
                    <span className={styles.indexNumeral}>{s.numeral}</span>
                    <ServiceSuit id={s.id} />
                  </span>
                ))}
                <span className={styles.cardTitle} data-title>
                  {s.card}
                </span>
                <span className={styles.foil} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.side}>
        {header}
        <ul className={styles.list}>
          {items.map((s, i) => {
            const on = i === active;
            return (
              <li key={s.id} className={styles.item} data-on={on}>
                <button
                  type="button"
                  className={styles.trigger}
                  aria-expanded={on}
                  aria-controls={`svc-desc-${s.id}`}
                  onMouseEnter={(e) =>
                    choose(
                      i,
                      e.currentTarget.querySelector<HTMLElement>("[data-name]"),
                    )
                  }
                  onFocus={(e) =>
                    choose(
                      i,
                      e.currentTarget.querySelector<HTMLElement>("[data-name]"),
                    )
                  }
                  onClick={() => choose(i)}
                >
                  <span className={styles.itemNumeral}>{s.numeral}</span>
                  <span className={styles.itemName} data-name>
                    {s.name}
                  </span>
                  <span className={styles.itemArrow} aria-hidden="true">
                    →
                  </span>
                </button>
                <div className={styles.descWrap}>
                  <p id={`svc-desc-${s.id}`} className={styles.desc}>
                    {s.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
