"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import type { TeamMember } from "@/content/home";
import { HERO_ASSETS } from "../Hero/heroAssets";
import { MagicPortrait } from "../Hero/magicPortrait";
import { freshCanvas, whileNear } from "@/lib/whileNear";
import { asset } from "@/lib/assets";
import styles from "./team.module.css";

const SCRAMBLE_CHARS = { en: "{}[]/#01", ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي" };
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
const src = (id: string, wizard: boolean, size: number) =>
  asset(`/hero/${id}-${wizard ? "wizard" : "base"}-${size}.webp`);

// The team cards. Hover a portrait (tap on touch screens) and the person turns into their wizard
// with the hero's own transformation (MagicPortrait: the burning front starts where you touched),
// while the role types itself into the wizard title. Without WebGL the two photos crossfade.
export function TeamGrid({
  lang,
  members,
}: {
  lang: "en" | "ar";
  members: TeamMember[];
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current!;
      const reduced = prefersReducedMotion();
      const cards = Array.from(
        root.querySelectorAll<HTMLElement>("[data-member]"),
      );
      const frames = cards.map((c) =>
        c.querySelector<HTMLElement>("[data-frame]")!,
      );
      const roles = cards.map((c) =>
        c.querySelector<HTMLElement>("[data-role]")!,
      );
      const portraits: (MagicPortrait | null)[] = cards.map(() => null);
      const state = cards.map(() => ({ p: 0 }));
      const dirty = cards.map(() => false);
      const wizard = cards.map(() => false);
      const offs: (() => void)[] = [];
      const on = <K extends keyof HTMLElementEventMap>(
        el: HTMLElement,
        type: K,
        fn: (e: HTMLElementEventMap[K]) => void,
      ) => {
        el.addEventListener(type, fn as EventListener);
        offs.push(() => el.removeEventListener(type, fn as EventListener));
      };
      const origin = (e: PointerEvent, i: number): [number, number] => {
        const r = frames[i].getBoundingClientRect();
        return [
          (e.clientX - r.left) / r.width,
          1 - (e.clientY - r.top) / r.height,
        ];
      };

      const tick = (_t: number, dtMs: number) =>
        portraits.forEach((p, i) => {
          if (p && (dirty[i] || (state[i].p > 0 && state[i].p < 1))) {
            p.progress = state[i].p;
            p.render(dtMs / 1000);
            dirty[i] = false;
          }
        });
      gsap.ticker.add(tick);
      offs.push(() => gsap.ticker.remove(tick));

      const turn = (
        i: number,
        toWizard: boolean,
        from: [number, number] = [0.5, 0.55],
      ) => {
        if (wizard[i] === toWizard) return;
        wizard[i] = toWizard;
        cards[i].dataset.look = toWizard ? "wizard" : "human";
        if (portraits[i]) portraits[i]!.origin = from;
        gsap.to(state[i], {
          p: toWizard ? 1 : 0,
          duration: reduced ? 0 : toWizard ? 1.4 : 0.9,
          ease: toWizard ? "power1.inOut" : "power2.inOut",
          overwrite: true,
          onUpdate: () => (dirty[i] = true),
        });
        const text = toWizard ? members[i].wizardRole : members[i].role;
        if (reduced) roles[i].textContent = text;
        else
          gsap.to(roles[i], {
            duration: 0.9,
            scrambleText: { text, chars: SCRAMBLE_CHARS[lang], speed: 0.5 },
            overwrite: true,
          });
      };

      // WebGL portraits, once the section is close.
      if (!reduced) {
        let gen = 0;
        offs.push(
          whileNear(root, () => {
            const mine = ++gen;
            cards.forEach(async (card, i) => {
              const id = members[i].id;
              try {
                const canvas = freshCanvas(card.querySelector("canvas")!); // a released canvas can't work again
                const p = new MagicPortrait(
                  canvas,
                  () => {
                    portraits[i] = null;
                    card.dataset.gl = "off";
                  },
                  () => (dirty[i] = true),
                );
                await p.load({
                  base: src(id, false, 640),
                  wizard: src(id, true, 640),
                  depthBase: asset(`/hero/${id}-base-depth.webp`),
                  depthWizard: asset(`/hero/${id}-wizard-depth.webp`),
                });
                if (!root.isConnected || mine !== gen) return p.destroy();
                if (p.lost) return void (card.dataset.gl = "off");
                p.progress = state[i].p;
                portraits[i] = p;
                dirty[i] = true;
                card.dataset.gl = "on";
              } catch {
                card.dataset.gl = "off";
              }
            });
            return () => {
              gen++;
              portraits.forEach((p, i) => {
                p?.destroy();
                portraits[i] = null;
                cards[i].dataset.gl = "off";
              });
            };
          }),
        );
      }

      const hover = window.matchMedia(HOVER_QUERY).matches;
      frames.forEach((f, i) => {
        if (hover) {
          on(f, "pointerenter", (e) => turn(i, true, origin(e, i)));
          on(f, "pointerleave", (e) => turn(i, false, origin(e, i)));
        } else on(f, "click", (e) => turn(i, !wizard[i], origin(e, i)));
      });
      return () => offs.forEach((off) => off());
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className={styles.grid}>
      {members.map((m) => {
        const a = HERO_ASSETS[m.id];
        return (
          <article
            key={m.id}
            className={styles.card}
            data-member
            data-look="human"
          >
            <div
              className={styles.frame}
              data-frame
              data-cursor="wand"
              style={{ "--ar": a.ar } as React.CSSProperties}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- same files and sizes as the hero */}
              <img
                className={styles.imgHuman}
                src={src(m.id, false, 640)}
                alt={`${m.name}, ${m.role}`}
                width={a.w}
                height={a.h}
                loading="lazy"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={styles.imgWizard}
                src={src(m.id, true, 640)}
                alt=""
                aria-hidden="true"
                width={a.w}
                height={a.h}
                loading="lazy"
              />
              <canvas className={styles.canvas} aria-hidden="true" />
            </div>
            <div className={styles.info}>
              <h3 className={styles.name}>{m.name}</h3>
              <span className={styles.role} data-role>
                {m.role}
              </span>
              <p className={styles.bio}>{m.bio}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
