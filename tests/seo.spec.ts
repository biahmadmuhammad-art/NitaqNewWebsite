import { expect, test } from "@playwright/test";
import { locales } from "@/i18n/config";
import { PUBLIC_PATHS } from "@/lib/seo";

// Runs over every page listed in PUBLIC_PATHS, in every language. A new page that
// forgets its canonical, hreflang, description or h1 fails here, not in Search Console.
for (const path of PUBLIC_PATHS) {
  for (const lang of locales) {
    const url = `/${lang}${path}`;

    test(`SEO basics: ${url}`, async ({ page }) => {
      await page.goto(url);

      const title = await page.title();
      expect(title.length, "title length").toBeGreaterThan(10);
      expect(title.length, "title length").toBeLessThanOrEqual(65);

      const description = await page.locator('meta[name="description"]').getAttribute("content");
      expect(description, "meta description").toBeTruthy();
      expect(description!.length, "description length").toBeLessThanOrEqual(160);

      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(canonical, "canonical").toMatch(new RegExp(`/${lang}${path}$`));

      for (const alt of [...locales, "x-default"]) {
        await expect(page.locator(`link[rel="alternate"][hreflang="${alt}"]`), `hreflang ${alt}`).toHaveCount(1);
      }

      await expect(page.locator("h1"), "exactly one h1").toHaveCount(1);

      // Every image needs an alt attribute (empty is fine for decoration, missing is not).
      await expect(page.locator("img:not([alt])")).toHaveCount(0);

      for (const block of await page.locator('script[type="application/ld+json"]').allTextContents()) {
        expect(() => JSON.parse(block), "JSON-LD parses").not.toThrow();
      }
    });
  }
}

test("sitemap lists every page in every language", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const path of PUBLIC_PATHS) {
    for (const lang of locales) expect(xml).toContain(`/${lang}${path}</loc>`);
  }
});

test("robots.txt points at the sitemap and hides the dashboard", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toContain("Sitemap:");
  expect(txt).toContain("Disallow: /admin");
});
