import { expect, test } from "@playwright/test";
import { siteRoutes } from "../app/data/site-routes";

const locales = [
  { code: "nl", label: "Perskit", title: "Vastgoed, open voor iedereen.", downloads: ["Download logo in donkere inkt (SVG)", "Download logo in lichte inkt (SVG)"] },
  { code: "en", label: "Press Kit", title: "Property information, open to everyone.", downloads: ["Download dark-ink logo (SVG)", "Download light-ink logo (SVG)"] },
  { code: "fr", label: "Kit de presse", title: "L'information immobilière, ouverte à tous.", downloads: ["Télécharger le logo en encre foncée (SVG)", "Télécharger le logo en encre claire (SVG)"] },
  { code: "de", label: "Pressekit", title: "Immobilieninformationen, offen für alle.", downloads: ["Logo in dunkler Tinte herunterladen (SVG)", "Logo in heller Tinte herunterladen (SVG)"] },
];

for (const { code, label, title, downloads } of locales) {
  const prefix = code === "nl" ? "" : `/${code}`;
  const path = `${prefix}/presskit`;

  test(`${code} presskit has localized metadata, previews and working SVG downloads`, async ({ page }) => {
    expect(siteRoutes).toContain(path);
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", code);
    await expect(page).toHaveTitle(`${label} | Vastgoed.org`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://vastgoed.org${path}`);
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description?.length).toBeGreaterThan(30);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", description!);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", `${label} | Vastgoed.org`);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", `https://vastgoed.org${path}`);
    for (const other of locales) {
      const localizedPath = `${other.code === "nl" ? "" : `/${other.code}`}/presskit`;
      await expect(page.locator(`link[rel="alternate"][hreflang="${other.code}"]`)).toHaveAttribute("href", `https://vastgoed.org${localizedPath}`);
      await expect(page.locator(`footer a[hreflang="${other.code}"]`)).toHaveAttribute("href", localizedPath);
    }
    await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute("href", "https://vastgoed.org/presskit");
    await expect(page.locator(`footer a[href="${path}"]`)).toHaveAttribute("aria-current", "page");
    await expect(page.locator(`footer a[href="${prefix}/contact"]`)).toBeVisible();
    await expect(page.locator('footer a[href="mailto:info@vastgoed.org"]')).toBeVisible();
    await expect(page.locator(".logo-preview img")).toHaveCount(2);

    for (const [index, ink] of ["dark", "light"].entries()) {
      const filename = `vastgoed-org-${ink}-ink.svg`;
      const src = `/copperplate/${filename}`;
      const image = page.locator(`.logo-preview img[src="${src}"]`);
      await expect(image).toBeVisible();
      await expect(image).toHaveAttribute("width", "1580");
      await expect(image).toHaveAttribute("height", "544");
      await expect(image).toHaveAttribute("alt", /Vastgoed\.org.+/);
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      const bounds = await image.boundingBox();
      expect(bounds!.width / bounds!.height).toBeCloseTo(1580 / 544, 2);
      const link = page.getByRole("link", { name: downloads[index], exact: true });
      await expect(link).toHaveAttribute("href", src);
      await expect(link).toHaveAttribute("download", filename);
      const download = page.waitForEvent("download");
      await link.click();
      const result = await download;
      expect(result.suggestedFilename()).toBe(filename);
      expect(await result.failure()).toBeNull();
    }

    await page.goto(prefix || "/");
    await page.locator("footer").getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(path);
  });

  test(`${code} presskit fits narrow mobile screens`, async ({ page }) => {
    for (const width of [320, 375, 768]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${code} at ${width}px`).toBe(true);
      for (const image of await page.locator(".logo-preview img").all()) {
        const bounds = await image.boundingBox();
        expect(bounds!.x).toBeGreaterThanOrEqual(0);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      }
    }
  });
}
