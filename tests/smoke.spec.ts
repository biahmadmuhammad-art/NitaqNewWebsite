import { expect, test } from "@playwright/test";

test.describe("both languages render", () => {
  for (const [lang, dir] of [["en", "ltr"], ["ar", "rtl"]] as const) {
    test(`/${lang} loads with dir=${dir} and no console errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      page.on("pageerror", (e) => errors.push(e.message));

      await page.goto(`/${lang}`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page.locator("h1")).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test("language switcher keeps the path and remembers the choice", async ({ page, context }) => {
    await page.goto("/en");
    // the switcher at the top (the footer has one too)
    await page.getByRole("link", { name: /switch language/i }).first().click();
    await expect(page).toHaveURL(/\/ar$/);
    const cookie = (await context.cookies()).find((c) => c.name === "NITAQ_LOCALE");
    expect(cookie?.value).toBe("ar");
  });

  test("unprefixed URLs redirect by Accept-Language, defaulting to English", async ({ browser }) => {
    const ar = await browser.newContext({ locale: "ar-EG" });
    const arPage = await ar.newPage();
    await arPage.goto("/");
    await expect(arPage).toHaveURL(/\/ar$/);
    await ar.close();

    const fr = await browser.newContext({ locale: "fr-FR" });
    const frPage = await fr.newPage();
    await frPage.goto("/");
    await expect(frPage).toHaveURL(/\/en$/);
    await fr.close();
  });
});
