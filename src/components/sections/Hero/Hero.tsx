import type { HeroContent } from "@/content/home";
import type { Locale } from "@/i18n/config";
import { HeroHeadline } from "./HeroHeadline";
import { HeroMarquee } from "./HeroMarquee";
import { HeroOrnaments } from "./HeroOrnaments";
import { HeroStage } from "./HeroStage";
import { HeroPauseButton } from "./HeroPauseButton";
import styles from "./hero.module.css";

type Props = HeroContent & { lang: Locale; topBar?: React.ReactNode };

export function Hero({ lang, topBar, ...c }: Props) {
  return (
    <section className={styles.hero} aria-labelledby="hero-heading">
      {topBar}
      <HeroOrnaments />
      <div className={styles.marquees} aria-hidden="true">
        <HeroMarquee items={c.marqueeA} variant="a" lang={lang} />
        <HeroMarquee items={c.marqueeB} variant="b" lang={lang} />
      </div>
      <HeroStage
        characters={c.characters}
        label={c.charactersLabel}
        lang={lang}
      />
      <div className={styles.scrim} aria-hidden="true" />
      {/* Desktop only (data-hero-mode="hover", set by the stage). */}
      <p className={styles.hint} aria-hidden="true">
        <span className={styles.hintHover}>{c.hoverHint} ◎</span>
      </p>
      <div className={styles.copy}>
        <HeroHeadline
          id="hero-heading"
          lead={c.lead}
          struck={c.struck}
          roles={c.roles}
          headline={c.headline}
          lang={lang}
        />
      </div>
      <HeroPauseButton pauseLabel={c.pauseLabel} playLabel={c.playLabel} />
    </section>
  );
}
