import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { locales } from "@/i18n/config";
import { PUBLIC_PATHS } from "@/lib/seo";

for (const path of PUBLIC_PATHS) {
  for (const lang of locales) {
    test(`no serious a11y violations: /${lang}${path}`, async ({ page }) => {
      test.slow(); // axe scans a page that never stops animating
      await page.goto(`/${lang}${path}`);
      const { violations } = await new AxeBuilder({ page }).analyze();
      const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });

    // Scroll animations often start content at opacity 0. With reduced motion,
    // nothing may stay hidden — and search crawlers see this state too.
    test(`reduced motion leaves content visible: /${lang}${path}`, async ({ browser }) => {
      const context = await browser.newContext({ reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(`/${lang}${path}`);
      // Wait until the hero has hydrated (it marks the look it isn't showing as aria-hidden),
      // rather than a fixed time: under parallel test load the page can take longer.
      await page.locator("[data-mode]").first().waitFor({ state: "attached" });
      await page.waitForTimeout(300);
      // aria-hidden elements are deliberate alternates (e.g. the wizard image before it's revealed).
      const hidden = await page.$$eval("h1, h2, h3, p, a, img", (els) =>
        els
          .filter((el) => !el.closest('[aria-hidden="true"]'))
          .filter((el) => Number(getComputedStyle(el).opacity) < 0.1)
          .map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(hidden).toEqual([]);
      await context.close();
    });
  }
}
