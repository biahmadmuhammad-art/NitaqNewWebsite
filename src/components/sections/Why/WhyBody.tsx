"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/gsap";
import type { WhyContent } from "@/content/home";
import { BookEmblem, BookFlourish } from "./bookArt";
import { Ribbons } from "./ribbons";
import styles from "./why.module.css";

const NUMERALS = ["I", "II", "III", "IV"];
const STRIPS = 6; // a turning page is this many hinged strips, so it can bend
const BEND = 7; // degrees between neighbouring strips at the height of a turn

// The spellbook and what hangs off it.
// - An old book lies open, glowing ribbons of magic rising off its pages. Each reason has its own
//   spread: its ink drawing on one page, its title on the other.
// - Desktop: hover a reason and the pages turn to its spread (several in a row if it's further
//   on), or grab a page and turn it by hand; left alone, the book turns to the next reason every
//   few seconds. Pages bend as they turn: the free edge trails when the book turns them itself
//   and leads when you pull it.
// - Phones: the book stays pinned at the top while the reasons scroll up as cards, each landing on
//   the one before; the book turns to the card that has just arrived.
// - In Arabic the book opens the other way, as Arabic books do.
// - The numbers count up once they're on screen. Crawlers, no-JS and reduced-motion visitors get
//   the final numbers, the book open on the first spread, and no ribbons.
export function WhyBody({ lang, content }: { lang: "en" | "ar"; content: WhyContent }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const n = content.points.length;

  useGSAP(
    () => {
      const root = rootRef.current!;
      const reduced = prefersReducedMotion();
      const dir = lang === "ar" ? -1 : 1;
      const points = Array.from(root.querySelectorAll<HTMLElement>("[data-point]"));
      const leaves = Array.from(root.querySelectorAll<HTMLElement>("[data-leaf]"));
      const book = root.querySelector<HTMLElement>("[data-book]")!;
      const wrap = root.querySelector<HTMLElement>("[data-book-wrap]")!;
      const offs: (() => void)[] = [];
      let ribbons: Ribbons | null = null;

      // ---- the pages ---------------------------------------------------------------------------
      // Leaf k carries reason k's title (front) and reason k+1's drawing (back). Turned leaves lie
      // on the spine's other side; the last one turned is on top there.
      const TURNED = -180 * dir;
      let spread = 0;
      // A hair of depth per leaf so no two sheets share a plane (they'd flicker); z is applied
      // before the turn, so a turned leaf stays above the left-hand page too.
      const settle = (k: number) => gsap.set(leaves[k], { z: k < spread ? 1 + k * 0.4 : 1 + (leaves.length - k) * 0.4 });
      // How far through its turn a leaf is (0 flat, 1 turned), and the look that goes with it: the
      // shadow on the paper and the bend. lead = +1 when the free edge leads (pulled by hand),
      // -1 when it trails (turned by the book); `towards` is the sign of the turn's direction.
      const shape = (leaf: HTMLElement, lead: 1 | -1, towards: number) => {
        const p = Math.abs(Number(gsap.getProperty(leaf, "rotationY"))) / 180;
        const lift = Math.sin(p * Math.PI);
        leaf.style.setProperty("--shade", lift.toFixed(3));
        leaf.style.setProperty("--bend", `${(lead * Math.sign(towards) * BEND * lift).toFixed(2)}deg`);
      };
      const flat = (leaf: HTMLElement) => {
        leaf.style.setProperty("--shade", "0");
        leaf.style.setProperty("--bend", "0deg");
      };
      leaves.forEach((_, k) => settle(k));
      const flipTo = (target: number) => {
        if (target === spread) return;
        const forward = target > spread;
        const moving = forward ? leaves.slice(spread, target) : leaves.slice(target, spread).reverse();
        spread = target;
        moving.forEach((leaf, j) => {
          const k = leaves.indexOf(leaf);
          gsap.to(leaf, {
            rotationY: forward ? TURNED : 0,
            duration: reduced ? 0 : 0.95,
            delay: reduced ? 0 : j * 0.2,
            ease: "power2.inOut",
            overwrite: true,
            onStart: () => {
              gsap.set(leaf, { z: 4 + j });
              // a ribbon rises off the page that's turning (pages[0] is the one on the left)
              ribbons?.spawn(forward === (dir === 1) ? 1 : 0);
            },
            onUpdate: () => shape(leaf, -1, forward ? TURNED : -TURNED),
            onComplete: () => {
              flat(leaf);
              settle(k);
            },
          });
        });
      };

      // ---- which reason is open ----------------------------------------------------------------
      let current = -1;
      let hovering = false;
      const activate = (i: number) => {
        if (i === current) return;
        current = i;
        points.forEach((p, k) => (p.dataset.on = String(k === i)));
        flipTo(i);
      };
      points.forEach((p, i) => {
        const enter = () => {
          hovering = true;
          activate(i);
        };
        const leave = () => (hovering = false);
        p.addEventListener("pointerenter", enter);
        p.addEventListener("pointerleave", leave);
        offs.push(() => {
          p.removeEventListener("pointerenter", enter);
          p.removeEventListener("pointerleave", leave);
        });
      });
      activate(0);

      // ---- turning a page by hand ----------------------------------------------------------------
      // Grab the page on the "next" side to turn forward, or on the "previous" side to turn back.
      // The page follows the pointer across the book; let go past the middle and it completes the
      // turn, otherwise it falls back.
      let drag: { id: number; k: number; forward: boolean; left: number; width: number; p: number } | null = null;
      let lastManual = -Infinity;
      const grab = (e: PointerEvent) => {
        if (e.button !== 0) return;
        const r = book.getBoundingClientRect();
        const onNextSide = e.clientX > r.left + r.width / 2 === (dir === 1);
        const k = onNextSide ? spread : spread - 1;
        if (k < 0 || k >= leaves.length || gsap.isTweening(leaves[k])) return;
        drag = { id: e.pointerId, k, forward: onNextSide, left: r.left, width: r.width, p: 0 };
        lastManual = performance.now();
        wrap.setPointerCapture(e.pointerId);
        wrap.dataset.dragging = "true";
        gsap.set(leaves[k], { z: 6 });
        ribbons?.spawn(onNextSide === (dir === 1) ? 1 : 0);
      };
      const pull = (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return;
        // 0 where the page lies, 1 at the far edge of the book
        const across = (e.clientX - drag.left) / drag.width;
        const fromNext = dir === 1 ? 1 - across : across;
        drag.p = Math.min(1, Math.max(0, drag.forward ? fromNext : 1 - fromNext));
        const leaf = leaves[drag.k];
        gsap.set(leaf, { rotationY: drag.forward ? TURNED * drag.p : TURNED * (1 - drag.p) });
        shape(leaf, 1, drag.forward ? TURNED : -TURNED);
      };
      const release = (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return;
        const { k, forward, p } = drag;
        drag = null;
        delete wrap.dataset.dragging;
        const leaf = leaves[k];
        const done = p > 0.4;
        const end = forward === done ? TURNED : 0;
        if (done) {
          spread = forward ? k + 1 : k;
          current = spread;
          points.forEach((pt, j) => (pt.dataset.on = String(j === spread)));
        }
        gsap.to(leaf, {
          rotationY: end,
          duration: reduced ? 0 : 0.35 + 0.45 * (done ? 1 - p : p),
          ease: "power2.out",
          overwrite: true,
          onUpdate: () => shape(leaf, -1, end === TURNED ? TURNED : -TURNED),
          onComplete: () => {
            flat(leaf);
            settle(k);
          },
        });
      };

      // Phones: the book and the cards are pinned together as one stage. Scrolling brings each card
      // up onto the one before (the book turns to it as it lands); after the last, everything holds
      // for a moment, then leaves together. The stacking is switched on here, so without JS (or with
      // reduced motion) the cards are a plain list.
      const mm = gsap.matchMedia();
      offs.push(() => mm.revert());
      mm.add("(max-width: 760px)", () => {
        if (reduced) return;
        const stage = root.querySelector<HTMLElement>("[data-reasons]")!;
        const stack = root.querySelector<HTMLElement>("[data-cards]")!;
        stack.dataset.stack = "on";
        const vh = () => window.innerHeight;
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            end: () => `+=${(n - 1) * vh() * 0.6 + vh() * 0.35}`,
            pin: true,
            scrub: 0.5,
            invalidateOnRefresh: true,
          },
          // on the timeline, not the trigger: the scrub smooths the timeline behind the scroll, and
          // the page should turn when the card actually lands
          onUpdate: () => activate(Math.min(n - 1, Math.floor(tl.time() + 0.15))),
        });
        points.slice(1).forEach((p) => tl.fromTo(p, { y: vh }, { y: 0, duration: 1 }));
        tl.to({}, { duration: 0.6 }); // the hold after the last card
        return () => {
          delete stack.dataset.stack;
        };
      });
      if (reduced) return () => offs.forEach((off) => off());

      // Desktop: left alone, the book turns to the next reason every few seconds; and any page can
      // be grabbed and turned by hand.
      mm.add("(min-width: 761px)", () => {
        const cycle = gsap.delayedCall(4.5, function next() {
          // not while hovering or dragging, nor for a while after a page was turned by hand
          if (!hovering && !drag && performance.now() - lastManual > 9000) activate((current + 1) % n);
          cycle.restart(true);
        });
        wrap.dataset.cursor = "grab";
        wrap.addEventListener("pointerdown", grab);
        wrap.addEventListener("pointermove", pull);
        wrap.addEventListener("pointerup", release);
        wrap.addEventListener("pointercancel", release);
        return () => {
          cycle.kill();
          delete wrap.dataset.cursor;
          wrap.removeEventListener("pointerdown", grab);
          wrap.removeEventListener("pointermove", pull);
          wrap.removeEventListener("pointerup", release);
          wrap.removeEventListener("pointercancel", release);
        };
      });

      // ---- ribbons, only while the book is on screen and motion isn't paused --------------------
      const canvas = root.querySelector<HTMLCanvasElement>("[data-smoke]")!;
      const rib = new Ribbons(canvas);
      ribbons = rib;
      // The pages' area in the canvas's own coordinates (on phones the canvas reaches above the
      // book's frame, so measure against the canvas, not the frame; the book's box includes the
      // cover's margin).
      const aim = () => {
        const b = book.getBoundingClientRect(),
          c = canvas.getBoundingClientRect();
        const x = b.left - c.left,
          y = b.top - c.top,
          cx = x + b.width / 2;
        const top = y + b.height * 0.12,
          bottom = y + b.height * 0.55;
        rib.pages = [
          { x0: x + b.width * 0.1, x1: cx - b.width * 0.08, y0: top, y1: bottom },
          { x0: cx + b.width * 0.08, x1: x + b.width * 0.9, y0: top, y1: bottom },
        ];
      };
      let visible = false;
      const tick = (_t: number, dtMs: number) => {
        if (!visible || document.documentElement.dataset.motion === "paused") return;
        rib.step(dtMs / 1000);
      };
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) aim();
        else rib.clear();
      });
      io.observe(wrap);
      const ro = new ResizeObserver(aim);
      ro.observe(wrap);
      gsap.ticker.add(tick);
      offs.push(() => {
        io.disconnect();
        ro.disconnect();
        gsap.ticker.remove(tick);
        rib.destroy();
      });

      // ---- entrance: the book rises and settles open; the reasons follow ------------------------
      gsap
        .timeline({ scrollTrigger: { trigger: root, start: "top 75%", once: true }, onUpdate: aim })
        .fromTo(book, { rotationX: 68, y: 60, opacity: 0 }, { rotationX: 26, y: 0, opacity: 1, duration: 1.3, ease: "power3.out" })
        .from(points, { y: 26, opacity: 0, duration: 0.8, stagger: 0.12, ease: "power3.out" }, 0.35);

      // Numbers count up from zero every time they come into view (from below or from above).
      root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        const target = Number(el.dataset.count);
        const c = { v: 0 };
        el.textContent = "0";
        const run = () => {
          c.v = 0;
          gsap.to(c, { v: target, duration: 1.8, ease: "power3.out", overwrite: true, onUpdate: () => (el.textContent = String(Math.round(c.v))) });
        };
        ScrollTrigger.create({ trigger: el, start: "top 85%", end: "bottom 10%", onEnter: run, onEnterBack: run });
      });
      return () => offs.forEach((off) => off());
    },
    { scope: rootRef },
  );

  // A leaf as a chain of hinged strips, each showing its slice of the page on either side; strip j
  // hangs off strip j-1's outer edge and turns a little more (--bend), which bends the page.
  const strips = (front: React.ReactNode, back: React.ReactNode, j = 0): React.ReactNode => (
    <div className={styles.strip}>
      <div className={styles.slice} style={{ "--o": j } as React.CSSProperties}>
        {front}
      </div>
      <div className={`${styles.slice} ${styles.sliceBack}`} style={{ "--o": STRIPS - 1 - j } as React.CSSProperties}>
        {back}
      </div>
      {j < STRIPS - 1 && strips(front, back, j + 1)}
    </div>
  );
  const drawingPage = (i: number, extra: string) => (
    <div className={`${styles.page} ${styles.drawingPage} ${extra}`}>
      <span className={styles.bigNumeral}>{NUMERALS[i]}</span>
      <BookEmblem index={i} />
      <span className={styles.folio}>{i * 2 + 1}</span>
    </div>
  );
  const titlePage = (i: number, extra: string) => (
    <div className={`${styles.page} ${styles.titlePage} ${extra}`}>
      <span className={styles.chapter}>— {NUMERALS[i]} —</span>
      <span className={styles.bookTitle}>{content.points[i].title}</span>
      <BookFlourish />
      <span className={styles.scribbles}>
        {[92, 100, 84, 96, 70].map((w, k) => (
          <i key={k} style={{ inlineSize: `${w}%` }} />
        ))}
      </span>
      <span className={styles.folio}>{i * 2 + 2}</span>
    </div>
  );

  return (
    <div ref={rootRef} className={styles.body}>
      {/* The book and the reasons: one grid on desktop; on phones, the stretch where the book stays pinned. */}
      <div className={styles.reasons} data-reasons>
        <div className={styles.bookWrap} data-book-wrap aria-hidden="true">
          <canvas className={styles.smoke} data-smoke />
          <div className={styles.book} data-book>
            <div className={styles.cover} />
            <div className={`${styles.stack} ${styles.stackStart}`} />
            <div className={`${styles.stack} ${styles.stackEnd}`} />
            {drawingPage(0, styles.pageStart)}
            {titlePage(n - 1, styles.pageEnd)}
            {Array.from({ length: n - 1 }, (_, k) => (
              <div key={k} className={styles.leaf} data-leaf={k}>
                {strips(titlePage(k, styles.front), drawingPage(k + 1, styles.back))}
              </div>
            ))}
            <span className={styles.spine} />
          </div>
        </div>

        <div className={styles.cards} data-cards>
          {content.points.map((p, i) => (
            <article key={i} className={styles.point} data-point data-on={i === 0} style={{ "--i": i } as React.CSSProperties}>
              <span className={styles.pointNumeral} aria-hidden="true">
                {NUMERALS[i]}
              </span>
              <h3 className={styles.pointTitle}>{p.title}</h3>
              <p className={styles.pointText}>{p.text}</p>
            </article>
          ))}
        </div>
      </div>

      <dl className={styles.stats}>
        {content.stats.map((s, i) => (
          <div key={i} className={styles.stat}>
            <dt className={styles.statLabel}>{s.label}</dt>
            <dd className={styles.statValue}>
              {s.prefix}
              <span data-count={s.value}>{s.value}</span>
              {s.suffix && <span className={styles.statSuffix}>{s.suffix}</span>}
            </dd>
          </div>
        ))}
      </dl>

      <div className={styles.cta}>
        <div>
          <h3 className={styles.ctaTitle}>{content.cta.title}</h3>
          <p className={styles.ctaText}>{content.cta.text}</p>
        </div>
        <a className={styles.ctaButton} href={content.cta.href}>
          <span>{content.cta.button}</span>
          <span className={styles.ctaArrow} aria-hidden="true">
            →
          </span>
        </a>
      </div>
    </div>
  );
}
