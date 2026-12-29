"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import type { HeroCharacter } from "@/content/home";
import { MagicPortrait } from "./magicPortrait";
import { freshCanvas, whileNear } from "@/lib/whileNear";
import { asset } from "@/lib/assets";
import { HERO_ASSETS } from "./heroAssets";
import { HERO_PAUSE_EVENT } from "./HeroPauseButton";
import styles from "./hero.module.css";

type Props = {
  characters: HeroCharacter[];
  label: string;
  lang: "en" | "ar";
};

const SIZES = "(min-width: 1100px) 38vw, (min-width: 768px) 40vw, 78vw";
const SCRAMBLE_CHARS = { en: "{}[]/#01", ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوي" };
// Auto mode: everyone starts human; the developer (middle) turns first, then right, then left.
const AUTO_ORDER = [1, 2, 0];
const AUTO_FIRST_DELAY = 1.6;
// Hover needs a real mouse AND room for three figures; everything else plays by itself.
// (Mirrored in hero.module.css, which picks the resting image before any JS runs.)
const AUTO_QUERY = "(max-width: 1099px), (hover: none), (pointer: coarse)";

type Mode = "hover" | "auto";

const variant = (id: string, wizard: boolean) =>
  asset(`/hero/${id}-${wizard ? "wizard" : "base"}`);

export function HeroStage({ characters, label, lang }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode | null>(null);

  useEffect(() => {
    const mq = window.matchMedia(AUTO_QUERY);
    const update = () => setMode(mq.matches ? "auto" : "hover");
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useGSAP(
    (_ctx, contextSafe) => {
      if (!mode) return;
      const stage = stageRef.current!;
      const track = trackRef.current!;
      const section = stage.closest("section")!;
      const cards = Array.from(
        stage.querySelectorAll<HTMLElement>("[data-card]"),
      );
      const labels = cards.map((c) =>
        c.querySelector<HTMLElement>("[data-label]")!,
      );
      const reduced = prefersReducedMotion();
      const narrowQuery = window.matchMedia("(max-width: 767px)");
      const safe = contextSafe!;

      // Resting look per character: on desktop the developer rests as the wizard (a hint that the
      // others hide one too); on touch/narrow screens everyone starts human and then transforms.
      const rest = characters.map(
        (c) => mode === "hover" && Boolean(c.startsAsWizard),
      );
      const look = [...rest]; // true = wizard
      const state = rest.map((r) => ({ progress: r ? 1 : 0 }));
      const portraits: (MagicPortrait | null)[] = cards.map(() => null);
      const dirty = cards.map(() => false);
      let disposed = false; // React Strict Mode mounts twice in dev; drop the first run's late loads
      stage.dataset.mode = mode;
      section.dataset.heroMode = mode;

      // Only the image on show is exposed to screen readers, with the matching description.
      const syncImages = (i: number) => {
        const imgs =
          cards[i].querySelectorAll<HTMLImageElement>("img[data-img]");
        imgs.forEach((img) => {
          const isWizard = img.dataset.img === "wizard";
          const shown = isWizard === look[i];
          img.alt = shown
            ? isWizard
              ? characters[i].wizardAlt
              : characters[i].alt
            : "";
          if (shown) img.removeAttribute("aria-hidden");
          else img.setAttribute("aria-hidden", "true");
        });
      };

      // JS takes over from the CSS pre-hydration guess: one label text, one visible image.
      cards.forEach((card, i) => {
        card.dataset.look = rest[i] ? "wizard" : "human";
        labels[i].textContent = rest[i]
          ? characters[i].wizardRole
          : characters[i].role;
        syncImages(i);
      });

      // ---- rendering: draw a portrait only when something changed -------------------------
      const tick = (_t: number, deltaMs: number) => {
        portraits.forEach((p, i) => {
          if (p && dirty[i]) {
            p.render(deltaMs / 1000);
            dirty[i] = false;
          }
        });
      };
      gsap.ticker.add(tick);

      // ---- the transformation --------------------------------------------------------------
      // Animate one character to human or wizard, label included. No-op if it's already there.
      const setLook = safe(
        (
          i: number,
          wizard: boolean,
          origin: [number, number] = [0.5, 0.55],
        ) => {
          if (look[i] === wizard) return;
          look[i] = wizard;
          cards[i].dataset.look = wizard ? "wizard" : "human";
          syncImages(i);
          const p = portraits[i];
          if (p) p.origin = origin;
          gsap.to(state[i], {
            progress: wizard ? 1 : 0,
            duration: reduced ? 0 : wizard ? 1.4 : 0.9,
            ease: wizard ? "power1.inOut" : "power2.inOut",
            overwrite: true,
            onUpdate: () => {
              if (portraits[i]) {
                portraits[i]!.progress = state[i].progress;
                dirty[i] = true;
              }
            },
          });
          const text = wizard ? characters[i].wizardRole : characters[i].role;
          if (reduced) labels[i].textContent = text;
          else
            gsap.to(labels[i], {
              duration: 0.9,
              scrambleText: { text, chars: SCRAMBLE_CHARS[lang], speed: 0.5 },
              overwrite: true,
            });
        },
      );

      const setActive = (i: number | null) => {
        cards.forEach((c, j) => (c.dataset.on = String(j === i)));
        if (i === null) delete stage.dataset.active;
        else stage.dataset.active = characters[i].id;
      };

      const originFrom = (
        e: PointerEvent,
        card: HTMLElement,
      ): [number, number] => {
        const r = card.getBoundingClientRect();
        return [
          (e.clientX - r.left) / r.width,
          1 - (e.clientY - r.top) / r.height,
        ];
      };

      // ---- WebGL, after the page has loaded (the plain images carry first paint) --------------
      // Alive only while the hero is near the screen (whileNear); each start is a new generation, so
      // a portrait still loading when the hero is left is thrown away rather than shown.
      let gen = 0;
      const initGL = safe(() => {
        if (reduced || disposed) return;
        const mine = ++gen;
        cards.forEach(async (card, i) => {
          const canvas = freshCanvas(card.querySelector("canvas")!); // a released canvas can't work again
          const shown = card.querySelector<HTMLImageElement>(
            `img[data-img="${look[i] ? "wizard" : "human"}"]`,
          )!;
          const src = shown.currentSrc || shown.src; // same size variant the browser already chose
          const width = src.match(/-(\d+)\.webp/)?.[1] ?? "1080";
          const id = characters[i].id;
          // Dev-only: /en?heroProgress=0.4 freezes every portrait mid-transformation for review
          // (and allows software WebGL, so headless screenshots can show it).
          const frozen =
            process.env.NODE_ENV !== "production" &&
            new URLSearchParams(location.search).get("heroProgress");
          try {
            const p = new MagicPortrait(
              canvas,
              () => {
                portraits[i] = null;
                card.dataset.gl = "off";
              },
              () => (dirty[i] = true),
              Boolean(frozen),
            );
            await p.load({
              base: `${variant(id, false)}-${width}.webp`,
              wizard: `${variant(id, true)}-${width}.webp`,
              depthBase: `${variant(id, false)}-depth.webp`,
              depthWizard: `${variant(id, true)}-depth.webp`,
            });
            if (disposed || mine !== gen) return p.destroy();
            if (p.lost) return void (card.dataset.gl = "off"); // lost while loading: keep the <img>
            if (frozen) state[i].progress = Number(frozen);
            p.progress = state[i].progress;
            portraits[i] = p;
            dirty[i] = true;
            card.dataset.gl = "on";
          } catch {
            card.dataset.gl = "off"; // keep the <img> crossfade
          }
        });
      });
      const stopGL = () => {
        gen++;
        portraits.forEach((p, i) => {
          p?.destroy();
          portraits[i] = null;
        });
        cards.forEach((c) => (c.dataset.gl = "off"));
      };
      // Idle-scheduled, and cancelled on unmount: two engines on one canvas would share its context.
      let cancelGL = () => {};
      const scheduleGL = () => {
        const begin = () => {
          cancelGL = whileNear(stage, () => {
            initGL();
            return stopGL;
          });
        };
        if ("requestIdleCallback" in window) {
          const id = window.requestIdleCallback(begin);
          cancelGL = () => window.cancelIdleCallback(id);
        } else {
          const id = setTimeout(begin, 200);
          cancelGL = () => clearTimeout(id);
        }
      };
      if (document.readyState === "complete") scheduleGL();
      else window.addEventListener("load", scheduleGL, { once: true });

      const cleanups: (() => void)[] = [
        () => {
          disposed = true;
          gsap.ticker.remove(tick);
          window.removeEventListener("load", scheduleGL);
          cancelGL();
          stopGL();
          delete stage.dataset.active;
          cards.forEach((c) => delete c.dataset.on);
        },
      ];
      const on = <K extends keyof HTMLElementEventMap>(
        el: HTMLElement,
        type: K,
        fn: (e: HTMLElementEventMap[K]) => void,
      ) => {
        el.addEventListener(type, fn as EventListener);
        cleanups.push(() => el.removeEventListener(type, fn as EventListener));
      };

      // Eased slide (the browser's smooth scroll has a fixed, flat curve). Scroll-snap is off while
      // GSAP drives scrollLeft, or it would fight every frame.
      const scrollToCard = safe((i: number, smooth: boolean) => {
        const c = cards[i];
        const max = track.scrollWidth - track.clientWidth;
        const left = Math.min(
          max,
          Math.max(0, c.offsetLeft - (track.clientWidth - c.clientWidth) / 2),
        );
        if (!smooth || reduced) {
          track.scrollLeft = left;
          return;
        }
        track.dataset.gliding = "true";
        gsap.to(track, {
          scrollLeft: left,
          duration: 1.1,
          ease: "power3.inOut",
          overwrite: true,
          onComplete: () => delete track.dataset.gliding,
        });
      });
      // Narrow screens show one character at a time: start on the developer, in the middle.
      if (narrowQuery.matches) scrollToCard(1, false);

      // ---- desktop with a mouse: whoever is hovered is the wizard ------------------------------
      // Hovering a character makes it the wizard and everyone else human; hovering nobody puts
      // everyone back at rest (the developer a wizard, the others human). Leave fires before the
      // next enter, so gliding from one figure to another just retargets the tweens.
      if (mode === "hover") {
        // Hover follows the person, not their box: a tiny opacity mask per look says whether the
        // pointer is on a visible pixel. Front figure first (the developer overlaps the others).
        type HitMap = { w: number; h: number; a: Uint8ClampedArray };
        const hitMaps: (HitMap | null)[][] = cards.map(() => [null, null]);
        characters.forEach((c, i) =>
          (["base", "wizard"] as const).forEach((v, k) => {
            const img = new Image();
            img.onload = () => {
              const cv = document.createElement("canvas");
              cv.width = img.naturalWidth;
              cv.height = img.naturalHeight;
              const g = cv.getContext("2d", { willReadFrequently: true })!;
              g.drawImage(img, 0, 0);
              hitMaps[i][k] = {
                w: cv.width,
                h: cv.height,
                a: g.getImageData(0, 0, cv.width, cv.height).data,
              };
            };
            img.src = asset(`/hero/${c.id}-${v}-hit.png`);
          }),
        );
        const frameOf = cards.map((c) =>
          c.querySelector<HTMLElement>(`.${styles.frame}`)!,
        );
        const order = cards
          .map((_, i) => i)
          .sort(
            (a, b) =>
              Number(getComputedStyle(cards[b]).zIndex || 0) -
              Number(getComputedStyle(cards[a]).zIndex || 0),
          );
        const hitTest = (e: PointerEvent) => {
          for (const i of order) {
            const r = frameOf[i].getBoundingClientRect();
            const u = (e.clientX - r.left) / r.width;
            const v = (e.clientY - r.top) / r.height;
            if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
            const map = hitMaps[i][look[i] ? 1 : 0];
            if (!map) return i; // mask not loaded yet: fall back to the box
            const alpha =
              map.a[
                (Math.floor(v * map.h) * map.w + Math.floor(u * map.w)) * 4
              ];
            if (alpha > 90) return i;
          }
          return -1;
        };

        let hovered = -1;
        const enter = (i: number, e: PointerEvent) => {
          setActive(i);
          cards.forEach((_, j) =>
            setLook(
              j,
              j === i,
              j === i ? originFrom(e, frameOf[i]) : undefined,
            ),
          );
        };
        const leave = (i: number, e: PointerEvent | null) => {
          setActive(null);
          cards.forEach((_, j) =>
            setLook(
              j,
              rest[j],
              j === i && e ? originFrom(e, frameOf[i]) : undefined,
            ),
          );
        };
        const retarget = (e: PointerEvent) => {
          const i = hitTest(e);
          if (i === hovered) {
            const p = i >= 0 ? portraits[i] : null;
            if (p && state[i].progress > 0 && state[i].progress < 1)
              p.origin = originFrom(e, frameOf[i]);
            return;
          }
          const prev = hovered;
          hovered = i;
          if (i >= 0) enter(i, e);
          else if (prev >= 0) leave(prev, e);
          stage.dataset.hoverPerson = i >= 0 ? "true" : "false";
        };
        on(section, "pointermove", retarget);
        on(section, "pointerleave", () => {
          if (hovered >= 0) leave(hovered, null);
          hovered = -1;
        });

        if (!reduced) {
          // Follow the pointer the way mina-massoud.com does:
          // - depth parallax on every portrait, from the pointer's position relative to it
          //   (clamped to its box), eased at 18% per frame;
          // - a slight 3D turn of the hovered figure only (≤ 3° / 2°), eased at 6% per frame.
          const target = cards.map(() => ({ x: 0, y: 0, rx: 0, ry: 0 }));
          const cur = cards.map(() => ({ x: 0, y: 0, rx: 0, ry: 0 }));
          const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
          const aim = (e: PointerEvent) => {
            cards.forEach((_, i) => {
              const r = frameOf[i].getBoundingClientRect();
              const x = clamp01((e.clientX - r.left) / r.width) - 0.5;
              const y = 0.5 - clamp01((e.clientY - r.top) / r.height);
              target[i].x = x;
              target[i].y = y;
              target[i].ry = i === hovered ? x * 2 * 3 : 0;
              target[i].rx = i === hovered ? y * 2 * 2 : 0;
            });
          };
          on(section, "pointermove", aim);
          on(section, "pointerleave", (e) => aim(e));
          const follow = () => {
            cur.forEach((c, i) => {
              const t = target[i];
              const dx = t.x - c.x,
                dy = t.y - c.y,
                drx = t.rx - c.rx,
                dry = t.ry - c.ry;
              const moving = Math.abs(dx) + Math.abs(dy) > 0.0005;
              const turning = Math.abs(drx) + Math.abs(dry) > 0.005;
              if (moving) {
                c.x += dx * 0.18;
                c.y += dy * 0.18;
              }
              if (turning) {
                c.rx += drx * 0.06;
                c.ry += dry * 0.06;
              }
              // The whole portrait drifts a few pixels toward the pointer and the hovered one turns
              // slightly; nothing inside the image is warped.
              if (moving || turning)
                frameOf[i].style.transform =
                  `perspective(900px) translate3d(${(c.x * 12).toFixed(2)}px, ${(-c.y * 7 - c.rx * 0.8).toFixed(2)}px, 0) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg)`;
            });
          };
          gsap.ticker.add(follow);
          cleanups.push(() => {
            gsap.ticker.remove(follow);
            frameOf.forEach((f) => (f.style.transform = ""));
          });
        }
        return () => cleanups.forEach((c) => c());
      }

      // ---- auto: each character is shown human, then turns; phones slide to the next ---------
      let step = 0;
      let current = -1;
      let pending: gsap.core.Tween | null = null;
      let paused = false;
      let inView = true;
      let holdUntil = 0;

      const running = () =>
        !paused && inView && !document.hidden && performance.now() >= holdUntil;

      const next = safe(() => {
        pending?.kill();
        if (!running()) {
          pending = gsap.delayedCall(1, next);
          return;
        }
        const i = AUTO_ORDER[step % AUTO_ORDER.length];
        const narrow = narrowQuery.matches;
        const prev = current;
        current = i;
        if (narrow) {
          scrollToCard(i, true);
          if (prev >= 0 && prev !== i)
            gsap.delayedCall(0.7, () => setLook(prev, false));
        } else if (prev >= 0 && prev !== i) {
          setLook(prev, false);
        }
        setActive(i);
        // Hold the human look a beat (the slide lands first on phones), then transform.
        pending = gsap.delayedCall(narrow ? 1.3 : 0.9, () => {
          setLook(i, true);
          step += 1;
          pending = gsap.delayedCall(3.2, next);
        });
      });
      pending = gsap.delayedCall(AUTO_FIRST_DELAY, next);

      // Touching the slider hands control to the visitor for a few seconds; a tap flips a figure.
      const hold = () => (holdUntil = performance.now() + 6000);
      on(track, "pointerdown", hold);
      on(track, "scroll", () => {
        if (performance.now() < holdUntil) hold();
      });
      cards.forEach((card, i) =>
        on(card, "click", () => {
          hold();
          if (current >= 0 && current !== i) setLook(current, false);
          setLook(i, !look[i]);
          setActive(look[i] ? i : null);
          current = look[i] ? i : -1;
          step = (AUTO_ORDER.indexOf(i) + 1) % AUTO_ORDER.length;
        }),
      );

      const io = new IntersectionObserver(
        ([entry]) => (inView = entry.isIntersecting),
        { threshold: 0.25 },
      );
      io.observe(stage);
      const onPause = (e: Event) => {
        paused = (e as CustomEvent<{ paused: boolean }>).detail.paused;
      };
      section.addEventListener(HERO_PAUSE_EVENT, onPause);
      cleanups.push(() => {
        pending?.kill();
        io.disconnect();
        section.removeEventListener(HERO_PAUSE_EVENT, onPause);
      });

      return () => cleanups.forEach((c) => c());
    },
    { scope: stageRef, dependencies: [mode], revertOnUpdate: true },
  );

  return (
    <div ref={stageRef} className={styles.stage}>
      {/* Physical order (writer · developer · designer) is the same in both languages.
          Focusable because it scrolls sideways on phones (arrow keys then move the slider). */}
      <div
        ref={trackRef}
        className={styles.track}
        dir="ltr"
        role="group"
        aria-label={label}
        tabIndex={0}
      >
        {characters.map((c) => {
          const wizardFirst = Boolean(c.startsAsWizard);
          const human = variant(c.id, false);
          const wizard = variant(c.id, true);
          return (
            <figure
              key={c.id}
              className={styles.card}
              data-card
              data-id={c.id}
              data-wizard-first={wizardFirst || undefined}
              style={
                {
                  "--ar": HERO_ASSETS[c.id].ar,
                  "--hf": HERO_ASSETS[c.id].hf,
                } as React.CSSProperties
              }
            >
              <div className={styles.frame}>
                {/* Pre-optimised WebP with alpha. Which one shows first is decided in CSS by screen
                    type (desktop: the developer as a wizard), then by data-look once JS runs. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  data-img="human"
                  className={styles.imgHuman}
                  src={`${human}-1080.webp`}
                  srcSet={`${human}-640.webp 640w, ${human}-1080.webp 1080w`}
                  sizes={SIZES}
                  width={HERO_ASSETS[c.id].w}
                  height={HERO_ASSETS[c.id].h}
                  alt={c.alt}
                  fetchPriority={c.id === "developer" ? "high" : "auto"}
                  loading="eager"
                  decoding="async"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  data-img="wizard"
                  className={styles.imgWizard}
                  src={`${wizard}-1080.webp`}
                  srcSet={`${wizard}-640.webp 640w, ${wizard}-1080.webp 1080w`}
                  sizes={SIZES}
                  width={HERO_ASSETS[c.id].w}
                  height={HERO_ASSETS[c.id].h}
                  alt=""
                  aria-hidden="true"
                  fetchPriority={wizardFirst ? "high" : "auto"}
                  loading={wizardFirst ? "eager" : "lazy"}
                  decoding="async"
                />
                <canvas className={styles.canvas} aria-hidden="true" />
              </div>
              <figcaption
                className={styles.label}
                dir={lang === "ar" ? "rtl" : "ltr"}
              >
                <span data-label>{c.role}</span>
                {wizardFirst && (
                  <span className={styles.labelWizardFirst}>
                    {c.wizardRole}
                  </span>
                )}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
