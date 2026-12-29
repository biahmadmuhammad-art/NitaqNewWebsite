"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { scrollToY } from "@/lib/scroll";
import { asset } from "@/lib/assets";
import type { MenuContent } from "@/content/home";
import styles from "./bottomNav.module.css";

// The site's menu: a frosted bar floating at the bottom of the screen ([Menu +] logo [Start a
// project]), after a-lign.studio. It slides up once the hero is behind you. Menu opens a panel
// upward out of the bar with the sections as big links (and the language switch); the button
// becomes Close and the + turns into ×. Escape, a click outside or picking a link closes it.
export function BottomNav({
  content,
  switcher,
}: {
  content: MenuContent;
  switcher: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Show the bar once the first screen is mostly scrolled past.
  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.45);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) toggleRef.current?.focus();
  };

  // Open / close: links rise in one after another; focus goes into the panel and comes back.
  useEffect(() => {
    const panel = panelRef.current!;
    const links = panel.querySelectorAll<HTMLElement>("[data-link]");
    if (open) {
      if (!prefersReducedMotion())
        gsap.fromTo(
          links,
          { yPercent: 60, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.05,
            ease: "power3.out",
            delay: 0.12,
          },
        );
      links[0]?.focus({ preventScroll: true });
      const onKey = (e: KeyboardEvent) => e.key === "Escape" && close(true);
      const onDown = (e: PointerEvent) =>
        !rootRef.current!.contains(e.target as Node) && close(false);
      window.addEventListener("keydown", onKey);
      window.addEventListener("pointerdown", onDown);
      return () => {
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("pointerdown", onDown);
      };
    }
  }, [open]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    const target = document.querySelector<HTMLElement>(href);
    if (!target) return;
    e.preventDefault();
    close(false);
    scrollToY(target.getBoundingClientRect().top + window.scrollY);
    history.replaceState(null, "", href);
  };

  return (
    <div
      ref={rootRef}
      className={styles.root}
      data-shown={shown || open}
      data-open={open}
    >
      <div className={styles.shell}>
        <nav
          ref={panelRef}
          id="site-menu"
          className={styles.panel}
          aria-label={content.label}
          aria-hidden={!open}
          inert={!open}
        >
          <ul className={styles.links}>
            {content.links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  data-link
                  className={styles.link}
                  onClick={(e) => go(e, l.href)}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className={styles.panelFoot}>{switcher}</div>
        </nav>
        <div className={styles.bar}>
          <button
            ref={toggleRef}
            type="button"
            className={styles.menuBtn}
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span className={styles.menuText}>
              {open ? content.close : content.open}
            </span>
          </button>
          <button
            type="button"
            className={styles.plus}
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setOpen((o) => !o)}
          >
            <span />
          </button>
          <a
            href="#main"
            className={styles.logo}
            aria-label="Nitaq"
            onClick={(e) => go(e, "#main")}
          >
            <Image
              src={asset("/brand/nitaq-wordmark-lime.svg")}
              alt=""
              width={70}
              height={26}
            />
          </a>
          <a
            href="#contact"
            className={styles.cta}
            onClick={(e) => go(e, "#contact")}
          >
            {content.cta}
          </a>
        </div>
      </div>
    </div>
  );
}
