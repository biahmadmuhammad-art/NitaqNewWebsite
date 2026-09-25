import { test } from "@playwright/test";
import { locales } from "@/i18n/config";
import { PUBLIC_PATHS } from "@/lib/seo";

// Not assertions — a contact sheet for review while the design is still moving.
// `npm run shots` writes .shots/<page>-<lang>-<width>.png at three widths.
const WIDTHS = [390, 768, 1440];

for (const path of PUBLIC_PATHS) {
  for (const lang of locales) {
    for (const width of WIDTHS) {
      test(`shot /${lang}${path} @${width}`, async ({ page }) => {
        test.skip(test.info().project.name !== "desktop", "one pass is enough");
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${lang}${path}`);
        await page.waitForLoadState("networkidle");
        const name = `${path.replace(/\//g, "_") || "home"}-${lang}-${width}`;
        await page.screenshot({ path: `.shots/${name}.png`, fullPage: true });
      });
    }
  }
}
