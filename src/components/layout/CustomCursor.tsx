"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { asset } from "@/lib/assets";
import { WAND as WAND_IMG } from "./wandCursor";

// The wand: a 3D render (scripts/render-service-icons.mjs wand), shown this tall, tilted this far
// about its tip, which is the hotspot. The cast swings it about the hand on its grip.
const WAND_H = 128;
const WAND_TILT = -28;
const S = WAND_H / WAND_IMG.h;
const TIP = [WAND_IMG.tip[0] * S, WAND_IMG.tip[1] * S];
const HAND = (() => {
  const dx = WAND_IMG.grip[0] * S - TIP[0],
    dy = WAND_IMG.grip[1] * S - TIP[1];
  const a = (WAND_TILT * Math.PI) / 180;
  return [
    TIP[0] + dx * Math.cos(a) - dy * Math.sin(a),
    TIP[1] + dx * Math.sin(a) + dy * Math.cos(a),
  ];
})();

const INTERACTIVE = "a, button, [role='button'], [data-cursor], label, summary";
const WAND = "[data-cursor='wand']";

// The site cursor: a hollow ring that tracks the pointer, and a small solid dot that chases the
// ring. Over anything clickable the ring grows and takes a faint lime fill. Over anything marked
// data-cursor="wand" (the project screens, where a click casts the spell) both give way to a
// magic wand, tilted, its crystal tip on the pointer, dropping sparks as it moves. On a click,
// and when it first arrives over a screen, it casts: raised up, struck down, sparks off the tip.
// Only on devices with a real mouse; touch screens keep their native behaviour, and the native
// cursor comes back if JS is off (the class that hides it is added here).
export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const wandRef = useRef<HTMLDivElement>(null);
  const armRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches) return;
    const ring = ringRef.current!;
    const dot = dotRef.current!;
    const wand = wandRef.current!;
    const arm = armRef.current!;
    const root = document.documentElement;
    root.classList.add("has-cursor");

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const ringX = gsap.quickTo(ring, "x", {
      duration: reduced ? 0 : 0.18,
      ease: "power3",
    });
    const ringY = gsap.quickTo(ring, "y", {
      duration: reduced ? 0 : 0.18,
      ease: "power3",
    });
    const dotX = gsap.quickTo(dot, "x", {
      duration: reduced ? 0 : 0.55,
      ease: "power3",
    });
    const dotY = gsap.quickTo(dot, "y", {
      duration: reduced ? 0 : 0.55,
      ease: "power3",
    });
    const wandX = gsap.quickTo(wand, "x", {
      duration: reduced ? 0 : 0.08,
      ease: "power2",
    });
    const wandY = gsap.quickTo(wand, "y", {
      duration: reduced ? 0 : 0.08,
      ease: "power2",
    });

    // Sparks falling off the wand's tip: a few short-lived dots, throttled.
    let lastSpark = 0;
    const spark = (x: number, y: number, burst = false) => {
      if (reduced) return;
      const s = document.createElement("span");
      s.className = "cursor-spark";
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      const a = burst
        ? Math.random() * Math.PI * 2
        : Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const d = burst ? 26 + Math.random() * 22 : 14 + Math.random() * 18;
      s.style.setProperty("--dx", `${(Math.cos(a) * d).toFixed(1)}px`);
      s.style.setProperty("--dy", `${(Math.sin(a) * d).toFixed(1)}px`);
      if (Math.random() < 0.4) s.dataset.violet = "";
      s.addEventListener("animationend", () => s.remove(), { once: true });
      document.body.appendChild(s);
    };

    // The cast: the wand swings about the hand on its grip (not about the tip, which leaves the
    // pointer for a moment): up, a sharp strike down with a burst from the tip, a springy settle.
    const star = wand.querySelector<HTMLElement>(".cursor-wand-tip")!;
    const burst = () => {
      const r = star.getBoundingClientRect();
      for (let k = 0; k < 10; k++)
        spark(r.left + r.width / 2, r.top + r.height / 2, true);
    };
    gsap.set(arm, {
      transformOrigin: `${HAND[0].toFixed(1)}px ${HAND[1].toFixed(1)}px`,
    });
    const cast = gsap
      .timeline({ paused: true })
      .to(arm, { rotation: 28, y: -12, duration: 0.2, ease: "power2.out" })
      .to(arm, { rotation: -32, y: 8, duration: 0.12, ease: "power3.in" })
      .add(burst)
      .to(arm, {
        rotation: 0,
        y: 0,
        duration: 0.7,
        ease: "elastic.out(1, 0.4)",
      });
    const flick = () => {
      if (reduced) return;
      if (!cast.isActive() || cast.progress() > 0.55) cast.restart();
    };

    let shown = false;
    let wandOn = false;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const target = e.target as Element | null;
      const overWand = Boolean(target?.closest?.(WAND));
      if (!shown) {
        shown = true;
        gsap.set([ring, dot, wand], { x: e.clientX, y: e.clientY });
        root.dataset.cursor = "on";
      }
      if (overWand !== wandOn) {
        wandOn = overWand;
        if (wandOn) {
          gsap.set(wand, { x: e.clientX, y: e.clientY }); // appear at the pointer, not fly in
          flick();
        }
        root.dataset.cursorMode = wandOn ? "wand" : "ring";
      }
      ringX(e.clientX);
      ringY(e.clientY);
      dotX(e.clientX);
      dotY(e.clientY);
      wandX(e.clientX);
      wandY(e.clientY);
      ring.dataset.hot = target?.closest?.(INTERACTIVE) ? "true" : "false";
      if (wandOn && e.timeStamp - lastSpark > 45) {
        lastSpark = e.timeStamp;
        spark(e.clientX, e.clientY);
      }
    };
    const leave = () => {
      shown = false;
      delete root.dataset.cursor;
    };
    const down = (e: PointerEvent) => {
      ring.dataset.down = "true";
      if (wandOn) {
        if (reduced)
          for (let k = 0; k < 9; k++) spark(e.clientX, e.clientY, true);
        flick();
      }
    };
    const up = () => (ring.dataset.down = "false");

    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    return () => {
      root.classList.remove("has-cursor");
      delete root.dataset.cursor;
      delete root.dataset.cursorMode;
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      cast.kill();
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" aria-hidden="true" />
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
      <div
        ref={wandRef}
        className="cursor-wand"
        aria-hidden="true"
        style={{ marginLeft: -TIP[0], marginTop: -TIP[1] }}
      >
        <div ref={armRef} className="cursor-wand-arm">
          {/* eslint-disable-next-line @next/next/no-img-element -- a cursor sprite, not content */}
          <img
            src={asset("/cursor/wand.webp")}
            alt=""
            width={Math.round(WAND_IMG.w * S)}
            height={WAND_H}
            draggable={false}
            style={{
              transform: `rotate(${WAND_TILT}deg)`,
              transformOrigin: `${TIP[0]}px ${TIP[1]}px`,
            }}
          />
          {/* the tip, rotated with the wand: where the sparks of a cast burst from */}
          <span
            className="cursor-wand-tip"
            style={{ left: TIP[0], top: TIP[1] }}
          />
        </div>
      </div>
    </>
  );
}
