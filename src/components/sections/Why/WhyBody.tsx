"use client";

import { useRef } from "react";
import { gsap, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/gsap";
import type { WhyContent } from "@/content/home";
import { BookEmblem, BookFlourish } from "./bookArt";
import { scrollToY } from "@/lib/scroll";
import { Ribbons } from "./ribbons";
import styles from "./why.module.css";

const NUMERALS = ["I", "II", "III", "IV"];
const STRIPS = 6; // a turning page is this many hinged strips, so it can bend
const BEND = 7; // degrees between neighbouring strips at the height of a turn
const TRAIL_H = 300; // the journey's trail: viewBox height; each reason gets 1000 units of width
const PAD = 0.08; // each reason's text starts this far into its column (keep in step with the CSS)
const STOP = 64; // a stop's size in px (keep in step with the CSS)
// A low wave through the whole track. It crosses the middle at each reason's stop, which sits at
// the start of the reason's heading: `cross` is that point, as a fraction of a column.
const trail = (n: number, cross = PAD + 0.04) => {
  const pts: [number, number][] = [[0, 150]];
  for (let i = 0; i < n; i++) {
    const x = (i + cross) * 1000;
    pts.push(
      [x, 150],
      [x + 250, i % 2 ? 178 : 122],
      [x + 500, 150],
      [x + 750, i % 2 ? 122 : 178],
    );
  }
  pts.push([n * 1000, 150]);
  return pts.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [x0, y0] = pts[Math.max(0, i - 2)],
      [x1, y1] = pts[i - 1],
      [x3, y3] = pts[Math.min(pts.length - 1, i + 1)];
    return `${d} C${(x1 + (x - x0) / 6).toFixed(1)},${(y1 + (y - y0) / 6).toFixed(1)} ${(x - (x3 - x1) / 6).toFixed(1)},${(y - (y3 - y1) / 6).toFixed(1)} ${x},${y}`;
  }, "");
};
const V = 12; // the open book's V: each half rises this many degrees from the spine (keep in step with --v in the CSS)

// The spellbook and what hangs off it.
// - An old book lies open, glowing ribbons of magic rising off its pages. Each reason has its own
//   spread: its ink drawing on one page, its title on the other.
// - Wide screens (> 900px): a horizontal journey. The section holds still while the reasons
//   travel past beside the book along a glowing trail that lights up as you go; the book turns to
//   each reason as it arrives. The pages can still be turned by hand.
// - Tablets: hover a reason and the pages turn to its spread (several in a row if it's further
//   on), or grab a page and turn it by hand; left alone, the book turns to the next reason every
//   few seconds. Pages bend as they turn: the free edge trails when the book turns them itself
//   and leads when you pull it.
// - Phones: the book stays pinned at the top while the reasons scroll up as cards, each landing on
//   the one before; the book turns to the card that has just arrived.
// - In Arabic the book opens the other way, as Arabic books do.
// - The numbers count up once they're on screen. Crawlers, no-JS and reduced-motion visitors get
//   the final numbers, the book open on the first spread, and no ribbons.
export function WhyBody({
  lang,
  content,
}: {
  lang: "en" | "ar";
  content: WhyContent;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const n = content.points.length;

  useGSAP(
    () => {
      const root = rootRef.current!;
      const reduced = prefersReducedMotion();
      const dir = lang === "ar" ? -1 : 1;
      const points = Array.from(
        root.querySelectorAll<HTMLElement>("[data-point]"),
      );
      const leaves = Array.from(
        root.querySelectorAll<HTMLElement>("[data-leaf]"),
      );
      const book = root.querySelector<HTMLElement>("[data-book]")!;
      const wrap = root.querySelector<HTMLElement>("[data-book-wrap]")!;
      const offs: (() => void)[] = [];
      let ribbons: Ribbons | null = null;

      // ---- the pages ---------------------------------------------------------------------------
      // Leaf k carries reason k's title (front) and reason k+1's drawing (back). A leaf at rest lies
      // at the angle of the half it's on (the book opens in a V), turned ones on the spine's other
      // side; the last one turned is on top there.
      const REST = -V * dir;
      const TURNED = (-180 + V) * dir;
      let spread = 0;
      // A hair of depth per leaf so no two sheets share a plane (they'd flicker); z is applied
      // before the turn, so a turned leaf stays above the left-hand page too.
      const settle = (k: number) =>
        gsap.set(leaves[k], {
          z: k < spread ? 1 + k * 0.4 : 1 + (leaves.length - k) * 0.4,
        });
      // How far through its turn a leaf is (0 flat, 1 turned), and the look that goes with it: the
      // shadow on the paper and the bend. lead = +1 when the free edge leads (pulled by hand),
      // -1 when it trails (turned by the book); `towards` is the sign of the turn's direction.
      const shape = (leaf: HTMLElement, lead: 1 | -1, towards: number) => {
        const p = Math.min(
          1,
          Math.max(
            0,
            (Number(gsap.getProperty(leaf, "rotationY")) - REST) /
              (TURNED - REST),
          ),
        );
        const lift = Math.sin(p * Math.PI);
        leaf.style.setProperty("--shade", lift.toFixed(3));
        leaf.style.setProperty(
          "--bend",
          `${(lead * Math.sign(towards) * BEND * lift).toFixed(2)}deg`,
        );
      };
      const flat = (leaf: HTMLElement) => {
        leaf.style.setProperty("--shade", "0");
        leaf.style.setProperty("--bend", "0deg");
      };
      leaves.forEach((leaf, k) => {
        gsap.set(leaf, { rotationY: REST });
        settle(k);
      });
      const flipTo = (target: number) => {
        if (target === spread) return;
        const forward = target > spread;
        const moving = forward
          ? leaves.slice(spread, target)
          : leaves.slice(target, spread).reverse();
        spread = target;
        moving.forEach((leaf, j) => {
          const k = leaves.indexOf(leaf);
          gsap.to(leaf, {
            rotationY: forward ? TURNED : REST,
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
      let journey = false; // the horizontal journey (wide screens) drives the pages
      let steering = false; // the page is gliding to a reason chosen in the book: the scroll mustn't turn pages
      let journeyTo: ((i: number) => void) | null = null; // scroll the journey to reason i
      const activate = (i: number) => {
        if (i === current) return;
        current = i;
        points.forEach((p, k) => (p.dataset.on = String(k === i)));
        flipTo(i);
      };
      points.forEach((p, i) => {
        const enter = () => {
          hovering = true;
          if (!journey) activate(i);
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
      let drag: {
        id: number;
        k: number;
        forward: boolean;
        left: number;
        width: number;
        p: number;
      } | null = null;
      let lastManual = -Infinity;
      const grab = (e: PointerEvent) => {
        if (e.button !== 0) return;
        const r = book.getBoundingClientRect();
        const onNextSide = e.clientX > r.left + r.width / 2 === (dir === 1);
        const k = onNextSide ? spread : spread - 1;
        if (k < 0 || k >= leaves.length || gsap.isTweening(leaves[k])) return;
        drag = {
          id: e.pointerId,
          k,
          forward: onNextSide,
          left: r.left,
          width: r.width,
          p: 0,
        };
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
        drag.p = Math.min(
          1,
          Math.max(0, drag.forward ? fromNext : 1 - fromNext),
        );
        const leaf = leaves[drag.k];
        gsap.set(leaf, {
          rotationY:
            REST + (TURNED - REST) * (drag.forward ? drag.p : 1 - drag.p),
        });
        shape(leaf, 1, drag.forward ? TURNED : -TURNED);
      };
      const release = (e: PointerEvent) => {
        if (!drag || e.pointerId !== drag.id) return;
        const { k, forward, p } = drag;
        drag = null;
        delete wrap.dataset.dragging;
        const leaf = leaves[k];
        const done = p > 0.4;
        const end = forward === done ? TURNED : REST;
        if (done) {
          spread = forward ? k + 1 : k;
          current = spread;
          points.forEach((pt, j) => (pt.dataset.on = String(j === spread)));
          journeyTo?.(spread); // on wide screens, take the page to this reason's part of the journey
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
          onUpdate: () =>
            activate(Math.min(n - 1, Math.floor(tl.time() + 0.15))),
        });
        points
          .slice(1)
          .forEach((p) => tl.fromTo(p, { y: vh }, { y: 0, duration: 1 }));
        tl.to({}, { duration: 0.6 }); // the hold after the last card
        return () => {
          delete stack.dataset.stack;
        };
      });
      if (reduced) return () => offs.forEach((off) => off());

      // Desktop: left alone, the book turns to the next reason every few seconds; and any page can
      // be grabbed and turned by hand.
      mm.add("(min-width: 761px) and (max-width: 900px)", () => {
        const cycle = gsap.delayedCall(4.5, function next() {
          // not while hovering or dragging, nor for a while after a page was turned by hand
          if (!hovering && !drag && performance.now() - lastManual > 9000)
            activate((current + 1) % n);
          cycle.restart(true);
        });
        return () => cycle.kill();
      });

      // Wide screens: the journey. The stage is pinned; the track of reasons slides sideways (toward
      // the start side), the trail lights up to where you are, and the book follows.
      mm.add("(min-width: 901px)", () => {
        journey = true;
        const stage = root.querySelector<HTMLElement>("[data-reasons]")!;
        const track = root.querySelector<HTMLElement>("[data-cards]")!;
        const lit = root.querySelector<SVGPathElement>("[data-trail]")!;
        const head = root.querySelector<HTMLElement>("[data-trail-head]")!;
        const stops = Array.from(
          root.querySelectorAll<HTMLElement>("[data-stop]"),
        );
        // The trail must pass through the stops, which sit at the headings' start: their place in a
        // column depends on its width, so redraw the path for the real size.
        const colW = track.offsetWidth / n;
        const cross = PAD + STOP / 2 / colW;
        root
          .querySelectorAll("[data-trail], [data-trail-base]")
          .forEach((path) => path.setAttribute("d", trail(n, cross)));
        const len = lit.getTotalLength();
        const at = (units: number) => {
          // the trail's point at x = units (binary search along the path)
          let lo = 0,
            hi = len;
          for (let k = 0; k < 22; k++) {
            const mid = (lo + hi) / 2;
            if (lit.getPointAtLength(mid).x < units) lo = mid;
            else hi = mid;
          }
          return lit.getPointAtLength(lo);
        };
        const draw = (p: number) => {
          const units = (p * (n - 1) + cross) * 1000; // the stop of the reason in view
          lit.style.clipPath = `inset(-20% ${(100 - (units / (n * 1000)) * 100).toFixed(3)}% -20% 0)`;
          const pt = at(units);
          head.style.insetInlineStart = `${(pt.x / (n * 1000)) * 100}%`;
          head.style.top = `${(pt.y / TRAIL_H) * 100}%`;
          const i = Math.min(n - 1, Math.round(p * (n - 1)));
          stops.forEach((s, k) => (s.dataset.on = String(k <= i)));
          if (!steering) activate(i);
        };
        stage.dataset.journey = "on";
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            end: () => `+=${(n - 1) * window.innerHeight * 0.95}`,
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
          onUpdate: () => draw(tl.progress()),
        });
        tl.fromTo(
          track,
          { xPercent: 0 },
          { xPercent: (-100 * dir * (n - 1)) / n, ease: "none" },
        );
        draw(0);
        // The light comes on over the journey (the reverse of metikulous.design's dusk): as it comes
        // in, the section turns white with a flicker, like a lamp switched on, while the rest of the
        // site goes dark; as it leaves, the light goes off again. --light (0–1) on the section drives
        // the colours (CSS); the ribbons turn from lime to purple so they still show on white.
        const section = root.closest("section")!;
        const spacer = stage.parentElement!; // the pin's spacer: spans the whole journey
        let lampOn = false;
        const setLight = (v: number) => {
          section.style.setProperty("--light", v.toFixed(3));
          if (ribbons) ribbons.tone = v;
          if (v > 0.5 && !lampOn) {
            lampOn = true;
            section.dataset.lit = "on";
          } else if (v < 0.15 && lampOn) {
            lampOn = false;
            delete section.dataset.lit;
          }
        };
        const light = ScrollTrigger.create({
          trigger: spacer,
          start: "top 80%",
          end: "bottom 75%", // dark again before the numbers below come into view
          onUpdate: (st) => {
            const p = st.progress,
              fade = 0.08;
            setLight(Math.max(0, Math.min(1, p / fade, (1 - p) / fade)));
          },
          onLeave: () => setLight(0),
          onLeaveBack: () => setLight(0),
        });
        journeyTo = (i) => {
          const st = tl.scrollTrigger!;
          steering = true;
          scrollToY(
            st.start + (i / (n - 1)) * (st.end - st.start),
            () => (steering = false),
          );
        };
        return () => {
          light.kill();
          section.style.removeProperty("--light");
          delete section.dataset.lit;
          journey = false;
          journeyTo = null;
          delete stage.dataset.journey;
          lit.style.clipPath = "";
        };
      });

      mm.add("(min-width: 761px)", () => {
        wrap.dataset.cursor = "grab";
        wrap.addEventListener("pointerdown", grab);
        wrap.addEventListener("pointermove", pull);
        wrap.addEventListener("pointerup", release);
        wrap.addEventListener("pointercancel", release);
        return () => {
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
          {
            x0: x + b.width * 0.1,
            x1: cx - b.width * 0.08,
            y0: top,
            y1: bottom,
          },
          {
            x0: cx + b.width * 0.08,
            x1: x + b.width * 0.9,
            y0: top,
            y1: bottom,
          },
        ];
      };
      let visible = false;
      const tick = (_t: number, dtMs: number) => {
        if (!visible || document.documentElement.dataset.motion === "paused")
          return;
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
        .timeline({
          scrollTrigger: { trigger: root, start: "top 75%", once: true },
          onUpdate: aim,
        })
        .fromTo(
          book,
          { rotationX: 78, y: 60, opacity: 0 },
          {
            rotationX: 50,
            y: 0,
            opacity: 1,
            duration: 1.3,
            ease: "power3.out",
          },
        )
        .from(
          points,
          {
            y: 26,
            opacity: 0,
            duration: 0.8,
            stagger: 0.12,
            ease: "power3.out",
          },
          0.35,
        );

      // Numbers count up from zero every time they come into view (from below or from above).
      root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        const target = Number(el.dataset.count);
        const c = { v: 0 };
        el.textContent = "0";
        const run = () => {
          c.v = 0;
          gsap.to(c, {
            v: target,
            duration: 1.8,
            ease: "power3.out",
            overwrite: true,
            onUpdate: () => (el.textContent = String(Math.round(c.v))),
          });
        };
        ScrollTrigger.create({
          trigger: el,
          start: "top 85%",
          end: "bottom 10%",
          onEnter: run,
          onEnterBack: run,
        });
      });
      return () => offs.forEach((off) => off());
    },
    { scope: rootRef },
  );

  // A leaf as a chain of hinged strips, each showing its slice of the page on either side; strip j
  // hangs off strip j-1's outer edge and turns a little more (--bend), which bends the page.
  const strips = (
    front: React.ReactNode,
    back: React.ReactNode,
    j = 0,
  ): React.ReactNode => (
    <div className={styles.strip}>
      <div className={styles.slice} style={{ "--o": j } as React.CSSProperties}>
        {front}
      </div>
      <div
        className={`${styles.slice} ${styles.sliceBack}`}
        style={{ "--o": STRIPS - 1 - j } as React.CSSProperties}
      >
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
            {/* The two halves, hinged at the spine: each a board, a block of pages and its open page. */}
            <div className={`${styles.half} ${styles.halfStart}`}>
              <div className={styles.board}>
                <span className={styles.boardEdge} />
              </div>
              <div className={styles.block}>
                <span className={styles.blockEdge} />
              </div>
              {drawingPage(0, styles.pageStart)}
            </div>
            <div className={`${styles.half} ${styles.halfEnd}`}>
              <div className={styles.board}>
                <span className={styles.boardEdge} />
              </div>
              <div className={styles.block}>
                <span className={styles.blockEdge} />
              </div>
              {titlePage(n - 1, styles.pageEnd)}
            </div>
            {Array.from({ length: n - 1 }, (_, k) => (
              <div key={k} className={styles.leaf} data-leaf={k}>
                {strips(
                  titlePage(k, styles.front),
                  drawingPage(k + 1, styles.back),
                )}
              </div>
            ))}
            <span className={styles.spine} />
          </div>
        </div>

        <div className={styles.window}>
          <div
            className={styles.cards}
            data-cards
            style={{ "--n": n } as React.CSSProperties}
          >
            {/* The journey's trail (wide screens): a faint path through all the reasons, lit up to where you are. */}
            <div className={styles.trail} aria-hidden="true">
              <svg
                viewBox={`0 0 ${n * 1000} ${TRAIL_H}`}
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="why-trail" x1="0" x2="1">
                    <stop offset="0" stopColor="#a594ff" />
                    <stop offset="0.5" style={{ stopColor: "var(--accent)" }} />
                    <stop offset="1" stopColor="#7de3c8" />
                  </linearGradient>
                </defs>
                <path
                  d={trail(n)}
                  className={styles.trailBase}
                  data-trail-base
                />
                <path d={trail(n)} className={styles.trailLit} data-trail />
              </svg>
              {content.points.map((_, i) => (
                <span
                  key={i}
                  className={styles.stop}
                  data-stop
                  data-on={i === 0}
                  style={{ insetInlineStart: `${((i + PAD) / n) * 100}%` }}
                >
                  <BookEmblem index={i} />
                </span>
              ))}
              <span className={styles.trailHead} data-trail-head />
            </div>
            {content.points.map((p, i) => (
              <article
                key={i}
                className={styles.point}
                data-point
                data-on={i === 0}
                style={{ "--i": i } as React.CSSProperties}
              >
                <span className={styles.pointNumeral} aria-hidden="true">
                  {NUMERALS[i]}
                </span>
                <h3 className={styles.pointTitle}>{p.title}</h3>
                <p className={styles.pointText}>{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </div>

      <dl className={styles.stats}>
        {content.stats.map((s, i) => (
          <div key={i} className={`${styles.stat} potion`}>
            <dt className={styles.statLabel}>{s.label}</dt>
            <dd className={styles.statValue}>
              {s.prefix}
              <span data-count={s.value}>{s.value}</span>
              {s.suffix && (
                <span className={styles.statSuffix}>{s.suffix}</span>
              )}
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
