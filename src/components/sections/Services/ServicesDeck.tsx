"use client";

import { useRef, useState } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import type { ServiceItem } from "@/content/home";
import { ServiceArt } from "./serviceArt";
import styles from "./services.module.css";

const SCRAMBLE_CHARS = { en: "</>{}[]#01", ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي" };

// The deck: a tarot card on one side, the list of services on the other. Hovering (or focusing,
// or tapping) a service flips the card over — its back passes by — to that service's face, and
// the face's numeral and name are typed in with the same code-scramble as the wizards' titles.
// Rapid hovering never stacks flips: each flip ends on whatever service is current by then.
export function ServicesDeck({ items, lang, header }: { items: ServiceItem[]; lang: "en" | "ar"; header: React.ReactNode }) {
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const goRef = useRef<(i: number) => void>(() => {});

  useGSAP(
    (_ctx, contextSafe) => {
      const root = rootRef.current!;
      const tilt = root.querySelector<HTMLElement>("[data-tilt]")!;
      const flipper = root.querySelector<HTMLElement>("[data-flipper]")!;
      const faces = Array.from(root.querySelectorAll<HTMLElement>("[data-face]"));
      const reduced = prefersReducedMotion();
      const rtl = lang === "ar";
      let shown = 0;
      let target = 0;
      let flipping = false;

      const showFace = (i: number) => faces.forEach((f, j) => (f.dataset.on = String(j === i)));
      const typeIn = (i: number) => {
        if (reduced) return;
        const face = faces[i];
        const numeral = face.querySelector<HTMLElement>("[data-numeral]")!;
        const title = face.querySelector<HTMLElement>("[data-title]")!;
        gsap.to(numeral, { duration: 0.6, scrambleText: { text: items[i].numeral, chars: "IVX", speed: 0.6 }, overwrite: true });
        gsap.to(title, { duration: 0.9, scrambleText: { text: items[i].card, chars: SCRAMBLE_CHARS[lang], speed: 0.5 }, overwrite: true });
      };
      showFace(0);

      const flip = contextSafe!(() => {
        if (flipping || target === shown) return;
        if (reduced) {
          shown = target;
          showFace(shown);
          return;
        }
        flipping = true;
        const dir = rtl ? -1 : 1;
        gsap
          .timeline({
            onComplete: () => {
              gsap.set(flipper, { rotationY: 0 });
              flipping = false;
              flip(); // catch up if the pointer moved on meanwhile
            },
          })
          .to(flipper, { rotationY: 180 * dir, duration: 0.36, ease: "power2.in" })
          .call(() => {
            shown = target;
            showFace(shown);
          })
          .to(flipper, { rotationY: 360 * dir, duration: 0.5, ease: "power3.out" })
          .call(() => typeIn(shown), undefined, "<0.05");
      });
      goRef.current = (i: number) => {
        target = i;
        flip();
      };

      // A slight lean toward the pointer, and a foil highlight that follows it.
      if (!reduced) {
        const rx = gsap.quickTo(tilt, "rotationX", { duration: 0.8, ease: "power3" });
        const ry = gsap.quickTo(tilt, "rotationY", { duration: 0.8, ease: "power3" });
        gsap.set(tilt, { transformPerspective: 1000 });
        const onMove = (e: PointerEvent) => {
          const r = tilt.getBoundingClientRect();
          const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
          const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
          ry((x - 0.5) * 10);
          rx((0.5 - y) * 8);
          tilt.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
          tilt.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        };
        const onLeave = () => {
          rx(0);
          ry(0);
        };
        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerleave", onLeave);
        return () => {
          root.removeEventListener("pointermove", onMove);
          root.removeEventListener("pointerleave", onLeave);
        };
      }
    },
    { scope: rootRef },
  );

  const choose = (i: number) => {
    setActive(i);
    goRef.current(i);
  };

  return (
    <div ref={rootRef} className={styles.body}>
      <div className={styles.deck} aria-hidden="true">
        <div className={`${styles.ghost} ${styles.ghostA}`} />
        <div className={`${styles.ghost} ${styles.ghostB}`} />
        <div className={styles.tilt} data-tilt>
          <div className={styles.flipper} data-flipper>
            <div className={styles.front}>
              {items.map((s) => (
                <div key={s.id} className={styles.face} data-face>
                  <span className={styles.numeral} data-numeral>
                    {s.numeral}
                  </span>
                  <div className={styles.artWrap}>
                    <ServiceArt id={s.id} />
                    <span className={styles.dust}>
                      {Array.from({ length: 8 }, (_, i) => (
                        <i key={i} style={{ "--i": i } as React.CSSProperties} />
                      ))}
                    </span>
                  </div>
                  <span className={styles.cardTitle} data-title>
                    {s.card}
                  </span>
                </div>
              ))}
              <span className={styles.foil} />
            </div>
            <div className={styles.back}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/nitaq-icon-lime.svg" alt="" width={64} height={64} />
            </div>
          </div>
        </div>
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
                onMouseEnter={() => choose(i)}
                onFocus={() => choose(i)}
                onClick={() => choose(i)}
              >
                <span className={styles.itemNumeral}>{s.numeral}</span>
                <span className={styles.itemName}>{s.name}</span>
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
