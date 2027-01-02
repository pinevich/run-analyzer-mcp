import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chrome" });
const base = "http://localhost/run-analyzer-mcp/";

function textRects() {
  return [...document.querySelectorAll("#features button img + span")].map((text) => {
    const { x, y, width, height } = text.getBoundingClientRect();
    return [x, y, width, height];
  });
}

try {
  for (const width of [320, 390, 1440]) {
    for (const lang of ["en", "ru", "hy"]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        isMobile: width < 720,
        hasTouch: width < 720,
      });
      const images = Promise.withResolvers();
      await page.route(`${base}**`, async (route) => {
        const file = route.request().url().slice(base.length);
        if (file.endsWith(".svg")) await images.promise;
        const path = !file || file.endsWith("/") ? `${file}index.html` : file;
        await route.fulfill({ path: `dist/${path}` });
      });
      await page.goto(base + (lang === "en" ? "" : `${lang}/`), { waitUntil: "domcontentloaded" });
      await page.evaluate(() => document.fonts.ready);
      const before = await page.evaluate(textRects);
      assert.equal(before.length, 3);
      images.resolve();
      await page.locator("#features img").evaluateAll((imgs) =>
        Promise.all(imgs.map((img) => img.decode())),
      );
      assert.deepEqual(await page.evaluate(textRects), before, `${lang} at ${width}px`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
