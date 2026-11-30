import { expect, test } from "@playwright/test";
import { categories, exampleEvent, fields, fieldSchema, selectDescription, specVersion } from "../app/data/property-spec";
import { siteRoutes } from "../app/data/site-routes";
import { sections } from "../app/data/sections";
import { locales } from "../app/data/content";

test("registry and all eight event templates agree without redefining NIP-99", () => {
  expect(new Set(fields.map(field => field.key)).size).toBe(fields.length);
  expect(Object.keys(fieldSchema.properties)).toEqual(fields.map(field => field.key));
  for (const category of categories) {
    for (const transaction of ["sale", "rent"] as const) {
      const event = exampleEvent(category, transaction);
      const plain = exampleEvent(category, transaction, false);
      expect(event.kind).toBe(30402);
      expect(event.content).toMatch(/^## /);
      expect(event.tags.filter(tag => !tag[0]!.startsWith("vastgoed"))).toEqual(plain.tags);
      expect(event.tags).toContainEqual(["vastgoed-schema", specVersion]);
      expect(event.tags).toContainEqual(["vastgoed", "category", category]);
      expect(event.tags).toContainEqual(["vastgoed", "transaction", transaction]);
      expect(event.tags).toContainEqual(["d", "example-genk-001"]);
      const price = event.tags.find(tag => tag[0] === "price")!;
      expect(price).toEqual(transaction === "rent" ? ["price", "1500", "EUR", "month"] : ["price", "395000", "EUR"]);
      for (const tag of event.tags) {
        expect(tag.every(value => typeof value === "string")).toBe(true);
        if (tag[0] !== "vastgoed") continue;
        expect(tag).toHaveLength(3);
        const field = fields.find(field => field.key === tag[1])!;
        expect(field, tag[1]).toBeDefined();
        if (field.options) expect(field.options).toContain(tag[2]);
        if (field.type === "boolean") expect(["true", "false"]).toContain(tag[2]);
        if (field.type === "integer") expect(tag[2]).toMatch(/^-?(0|[1-9]\d*)$/);
      }
    }
  }
});

test("language selection handles fallback, conflicts and legacy data without mutation", () => {
  const event = exampleEvent("residential", "sale");
  const original = JSON.stringify(event);
  expect(selectDescription(event, "NL-be")).toContain("Dit is een voorbeeld");
  expect(selectDescription(event, "fr-CA")).toContain("Ceci est un exemple");
  expect(selectDescription(event, "de")).toBe(event.content);
  expect(selectDescription(exampleEvent("residential", "sale", false), "nl")).toBe(event.content);
  expect(JSON.stringify(event)).toBe(original);
  event.tags.push(["vastgoed-i18n", "nl-BE", "Conflicting", "", "Do not choose this"]);
  expect(selectDescription(event, "nl-BE")).toBe(event.content);
  event.tags.push(["vastgoed-i18n", "fr", "French", "", "Bare French"]);
  expect(selectDescription(event, "fr-CA")).toBe("Bare French");
  event.tags.push(["vastgoed-language", "fr"]);
  expect(selectDescription(event, "fr-CA")).toBe(event.content);
});

for (const { code } of locales) {
  const prefix = code === "nl" ? "" : `/${code}`;
  test(`${code}: dedicated sections and specification navigation`, async ({ page }) => {
    for (const section of sections) {
      await page.goto(`${prefix}/${section.slug}`);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://vastgoed.org${prefix}/${section.slug}`);
      await expect(page.locator("html")).toHaveAttribute("lang", code);
    }
    await page.goto(`${prefix}/specification/multilingual`);
    await expect(page.locator("h1")).toHaveText("One listing. Every language.");
    await page.getByRole("link", { name: "EN", exact: true }).click();
    await expect(page).toHaveURL("/en/specification/multilingual");
  });
}

test("explorer filters fields and updates JSON while preserving generic fallback", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en/specification");
  await expect(page.getByRole("heading", { name: "bedrooms", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "industrial", exact: true }).click();
  await expect(page.getByRole("heading", { name: "bedrooms", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /^clear height$/i })).toBeVisible();
  await page.getByRole("combobox", { name: "Transaction", exact: true }).selectOption("rent");
  await expect(page.getByRole("heading", { name: "Minimum lease duration" })).toBeVisible();
  await page.getByLabel("Find an input").fill("power");
  await expect(page.getByRole("heading", { name: /^clear height$/i })).toHaveCount(0);
  await page.getByRole("combobox", { name: "Currency", exact: true }).selectOption("GBP");
  let event = JSON.parse(await page.locator(".event-json").innerText());
  expect(event.tags).toContainEqual(["price", "1500", "GBP", "month"]);
  await expect(page.getByTestId("selected-description")).toContainText("Dit is een voorbeeld");
  await page.getByRole("combobox", { name: "Preferred reader language", exact: true }).selectOption("fr-CA");
  await expect(page.getByTestId("selected-description")).toContainText("Ceci est un exemple");
  await expect(page.getByTestId("actual-language")).toContainText("fr-BE");
  await page.getByLabel("Include proposed Vastgoed fields and translations").uncheck();
  await expect(page.getByTestId("selected-description")).toContainText("Illustrative rental listing");
  event = JSON.parse(await page.locator(".event-json").innerText());
  expect(event.tags.some((tag: string[]) => tag[0]?.startsWith("vastgoed"))).toBe(false);
  await page.getByRole("button", { name: "Copy JSON" }).click();
  expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual(event);
});

test("downloads and sitemap expose the same specification", async ({ request }) => {
  const registry = await request.get("/specification/registry.json");
  expect(registry.ok()).toBe(true);
  expect((await registry.json()).fields).toEqual(fields);
  const schema = await request.get("/specification/fields.schema.json");
  expect(await schema.json()).toEqual(fieldSchema);
  const examples = await request.get("/specification/examples.json");
  expect((await examples.json()).examples).toHaveLength(8);
  const document = await request.get("/specification/property-profile.md");
  expect(await document.text()).toContain(specVersion);
  const sitemap = await request.get("/sitemap.xml");
  const xml = await sitemap.text();
  for (const path of siteRoutes) expect(xml).toContain(`<loc>https://vastgoed.org${path}</loc>`);
});

test("new pages work on narrow screens and have no browser errors", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (/hydration/i.test(message.text())) errors.push(message.text()); });
  for (const path of ["/de/keys", "/en/specification", "/en/specification/multilingual", "/en/specification/location-media", "/en/specification/compatibility"]) {
    await page.goto(path);
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${path} at ${width}px`).toBe(true);
    }
  }
  await page.screenshot({ path: testInfo.outputPath("specification-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.screenshot({ path: testInfo.outputPath("specification-mobile.png"), fullPage: true });
  expect(errors).toEqual([]);
});
