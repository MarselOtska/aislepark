import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fee } from "../lot.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch();
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 960 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      process.env.SITE_URL || pathToFileURL(resolve("docs/index.html")).href,
    );
    const click = (id) => page.locator("#" + id).click({ timeout: 3000 });
    await click("theme");
    await click("theme");
    await page.getByLabel("B01 available").click({ timeout: 3000 });
    await click("advance");
    await page.waitForFunction(
      () => document.querySelector("#phase").textContent.includes("Parked"),
      null,
      { timeout: 4000 },
    );
    for (const m of [1, 15, 16, 75, 76, 240]) {
      await page.locator("#minutes").fill(String(m));
      assert.equal(
        await page.locator("#fee").textContent(),
        "$" + (fee(m * 60000, 350, 15) / 100).toFixed(2),
      );
    }
    await click("advance");
    assert.match(
      decodeURIComponent(await page.locator("#receipt").getAttribute("href")),
      /Bay B01/,
    );
    await click("reset");
    assert.equal(await page.locator("#free").textContent(), "10 / 24 free");
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const value = (id) => page.locator("#" + id).textContent();
    assert.equal(await value("net"), "-$600.00");
    assert.equal(await value("payback"), "18 months");
    await page.locator("#realized").fill("0");
    assert.equal(await value("payback"), "No payback");
    await page.locator("#setup").fill("0");
    await page.locator("#monthly").fill("0");
    assert.equal(await value("roi"), "Undefined");
    await page.locator("#visits").fill("-1");
    assert(await page.locator("#brief").isHidden());
    await page.getByText("Restore example").click();
    await page.locator("#brief").waitFor({ state: "visible", timeout: 2000 });
    assert.match(
      decodeURIComponent(await page.locator("#brief").getAttribute("href")),
      /First-year net = -\$600.00/,
    );
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
