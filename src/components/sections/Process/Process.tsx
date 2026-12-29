import type { Locale } from "@/i18n/config";
import type { ProcessContent } from "@/content/home";
import { ProcessSteps } from "./ProcessSteps";
import { ProcessWord } from "./ProcessWord";
import styles from "./process.module.css";

// How we work: one big word held in the middle of the screen, formed out of smoke with magic
// light running across its letters, while the step cards rise past it one after another. The word
// stays a little after the last card, then the section moves on.
export function Process({
  title,
  steps,
  stepLabel,
  lang,
}: ProcessContent & { lang: Locale }) {
  return (
    <section
      id="process"
      className={styles.process}
      aria-labelledby="process-title"
    >
      <ProcessWord title={title} lang={lang} />
      <ProcessSteps steps={steps} stepLabel={stepLabel} />
    </section>
  );
}
