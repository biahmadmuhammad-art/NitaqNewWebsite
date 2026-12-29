"use client";

import { useState } from "react";
import { DotLottieReact, type DotLottie } from "@lottiefiles/dotlottie-react";
import { ScrollTrigger, prefersReducedMotion, useGSAP } from "@/lib/gsap";

type Props = {
  src: string;
  /** Accessible name; pass `null` for a purely decorative animation. */
  label: string | null;
  className?: string;
  /** ScrollTrigger range, as "trigger viewport" pairs. */
  start?: string;
  end?: string;
};

// A Lottie whose playhead follows the scroll. Under reduced motion it shows the last frame and stays still.
export function ScrubLottie({
  src,
  label,
  className,
  start = "top 80%",
  end = "bottom 20%",
}: Props) {
  const [player, setPlayer] = useState<DotLottie | null>(null);

  useGSAP(
    () => {
      if (!player) return;
      let trigger: ScrollTrigger | undefined;

      const bind = () => {
        const last = player.totalFrames - 1;
        if (prefersReducedMotion()) {
          player.setFrame(last);
          return;
        }
        trigger = ScrollTrigger.create({
          trigger: player.canvas as HTMLCanvasElement,
          start,
          end,
          scrub: true,
          onUpdate: (st) => player.setFrame(st.progress * last),
        });
      };

      if (player.isLoaded) bind();
      else player.addEventListener("load", bind);

      return () => {
        player.removeEventListener("load", bind);
        trigger?.kill();
      };
    },
    { dependencies: [player, start, end] },
  );

  return (
    <DotLottieReact
      src={src}
      autoplay={false}
      dotLottieRefCallback={setPlayer}
      className={className}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
    />
  );
}
