import { expect, test } from "@playwright/test";
import { sections } from "../app/data/sections";

const pages = ["/en", "/en/agents", "/en/specification/publication", "/en/examples", "/en/contact"];
const chapters = ["", "/publication", "/multilingual", "/location-media", "/compatibility"];

test("typography matches vastgoed.net without loading different webfonts", async ({ page }) => {
  await page.goto("/en");
  for (const selector of ["body", ".sh-brand .brand", ".sh-desktop .sh-link"]) {
    expect(await page.locator(selector).first().evaluate(el => getComputedStyle(el).fontFamily)).toBe('"Helvetica Neue", Helvetica, Arial, sans-serif');
  }
  expect(await page.locator("h1").evaluate(el => getComputedStyle(el).fontFamily)).toBe('Georgia, "Times New Roman", serif');
  expect(await page.locator("h1").evaluate(el => getComputedStyle(el).fontWeight)).toBe("400");
  expect(await page.locator(".sh-desktop .sh-link").first().evaluate(el => getComputedStyle(el).fontSize)).toBe("12px");
  await expect(page.locator('link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]')).toHaveCount(0);
});

test("shared header matches vastgoed.net logo positioning and row height", async ({ page }) => {
  for (const width of [320, 375, 600, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/examples");
    const header = await page.locator(".shared-header").boundingBox();
    const logo = await page.locator(".sh-brand .brand").boundingBox();
    const symbol = await page.locator(".sh-brand svg").boundingBox();
    expect(header!.height).toBe(81);
    expect(logo!.x).toBe(width <= 600 ? 16 : Math.max(32, (width - 1664) / 2));
    expect(logo!.y + logo!.height / 2).toBe(40);
    expect(symbol!.width).toBe(30);
    expect(symbol!.height).toBe(34);
    expect(await page.locator(".sh-brand .brand").evaluate(el => getComputedStyle(el).fontSize)).toBe(width <= 390 ? "23px" : width <= 600 ? "25px" : "28px");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test("every page family exposes direct destinations and all learning/specification pages", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const path of pages) {
    await page.goto(path);
    const header = page.locator(".shared-header");
    for (const destination of ["/en", "/en/specification", "/en/examples", "/en/contact"]) {
      await expect(header.locator(`.sh-desktop a[href="${destination}"]`).first()).toBeVisible();
    }
    await header.locator(".sh-learn-trigger").click();
    for (const { slug } of sections) await expect(header.locator(`.sh-dropdown a[href="/en/${slug}"]`)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(header.locator(".sh-learn-trigger")).toBeFocused();
    await header.locator(".sh-chapter-trigger").click();
    for (const chapter of chapters) await expect(header.locator(`.sh-chapters a[href="/en/specification${chapter}"]`)).toBeVisible();
    await header.locator('.sh-chapters a[href="/en/specification/compatibility"]').click();
    await expect(page).toHaveURL("/en/specification/compatibility");
    await expect(header.locator("details[open]")).toHaveCount(0);
  }
});

test("mobile navigation reaches all pages, marks the active page and restores focus on Escape", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (/hydration/i.test(message.text())) errors.push(message.text()); });
  for (const path of pages) {
    await page.goto(path);
    await page.locator(".mobile-toggle").click();
    const panel = page.locator("#mobile-navigation");
    await expect(panel).toBeVisible();
    for (const destination of ["/en", "/en/specification", "/en/examples", "/en/contact", ...sections.map(({ slug }) => `/en/${slug}`), ...chapters.map(chapter => `/en/specification${chapter}`)]) {
      await expect(panel.locator(`a[href="${destination}"]`).first()).toBeVisible();
    }
    await expect(panel.locator(`a[href="${path}"]`).first()).toHaveAttribute("aria-current", "page");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await panel.locator("a").first().focus();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(page.locator(".mobile-toggle")).toBeFocused();
    await page.locator(".mobile-toggle").click();
    await panel.locator('a[href="/en/examples"]').click();
    await expect(panel).toBeHidden();
    await expect(page).toHaveURL("/en/examples");
  }
  await page.locator(".mobile-toggle").click();
  await page.screenshot({ path: testInfo.outputPath("mobile-menu.png"), fullPage: false });
  expect(errors).toEqual([]);
});

test("shared language switch keeps chapters, selected examples, query and hash", async ({ page }) => {
  for (const suffix of ["/specification/multilingual", "/examples?example=industrial-rent#selected-workspace", "/keys"]) {
    await page.goto(`/en${suffix}`);
    await page.locator(".language-trigger").click();
    await page.locator(".language-options").getByRole("link", { name: "Français", exact: true }).click();
    await expect(page).toHaveURL(`/fr${suffix}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator(".language-options")).toHaveCount(0);
  }
});
