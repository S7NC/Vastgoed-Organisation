import { expect, test } from "@playwright/test";
import { listingExamples } from "../app/data/listing-examples";
import { toEventTemplate } from "../app/data/publication-codec";

test("all eight previews, JSON representations and downloads use the same draft", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en/examples");
  await expect(page.locator(".example-card")).toHaveCount(8);
  for (const example of listingExamples) {
    await page.locator(".example-card").filter({ has: page.locator(".card-label", { hasText: example.label }) }).click();
    await expect(page).toHaveURL(new RegExp(`example=${example.id}`));
    await expect(page.locator("#preview-title")).toHaveText(example.draft.title);
    expect(JSON.parse(await page.locator("#json-output").innerText())).toEqual(example.draft);
    await expect(page.locator(".listing-price")).toContainText(example.draft.price!.amount);
  }
  await page.getByRole("tab", { name: "Unsigned event", exact: true }).click();
  const expected = toEventTemplate(listingExamples[7]!.draft);
  expect(JSON.parse(await page.locator("#json-output").innerText())).toEqual(expected);
  await page.getByRole("button", { name: "Copy JSON" }).click();
  await expect(page.locator(".copy-status")).toContainText("copied");
  expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual(expected);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download selected" }).click();
  expect((await download).suggestedFilename()).toBe("industrial-rent-event.json");
  await page.reload();
  await expect(page.locator("#preview-title")).toHaveText(listingExamples[7]!.draft.title);
});

test("transaction/category controls, subtype conditions and keyboard tabs are usable", async ({ page }) => {
  await page.goto("/en/examples?example=land-sale");
  await page.getByRole("button", { name: "For rent", exact: true }).click();
  await expect(page.locator("#preview-title")).toHaveText(listingExamples[1]!.draft.title);
  await page.getByRole("button", { name: "Industrial", exact: true }).click();
  await expect(page.locator("#preview-title")).toHaveText(listingExamples[7]!.draft.title);
  await page.getByRole("tab", { name: "Authoring object" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Unsigned event", exact: true })).toBeFocused();
  await expect(page.getByRole("tab", { name: "Unsigned event", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.getByLabel("Browse category").selectOption("industrial");
  await page.locator(".subtype-chips").getByRole("button", { name: "workshop", exact: true }).click();
  await page.locator(".catalogue-fields summary").click();
  await expect(page.locator(".catalogue-field").filter({ hasText: "temperature_min" })).toHaveCount(0);
  await page.locator(".subtype-chips").getByRole("button", { name: "cold storage", exact: true }).click();
  await expect(page.locator(".catalogue-field").filter({ hasText: "temperature_min" })).toBeVisible();
});

test("examples are linked, responsive and free of hydration errors", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (/hydration/i.test(message.text())) errors.push(message.text()); });
  await page.goto("/en/specification");
  await page.getByRole("link", { name: "Explore all eight listing examples" }).click();
  await expect(page).toHaveURL("/en/examples");
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/examples?example=industrial-rent");
    await expect(page.locator("#preview-title")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${width}px`).toBe(true);
  }
  await page.screenshot({ path: testInfo.outputPath("examples-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.screenshot({ path: testInfo.outputPath("examples-mobile.png"), fullPage: true });
  expect(errors).toEqual([]);
});
