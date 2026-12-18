import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(5000);
  await page.goto("http://127.0.0.1:3187");
  await page.getByText("Parking overview").waitFor();
  if (process.env.CAPTURE_DEMO === "yes")
    await page.screenshot({ path: "docs/demo.png" });
  await page.getByLabel("License plate").fill("TEST42");
  await page.getByText("Issue ticket").click();
  await page.getByText("Record exit").click();
  await page.getByText("Free", { exact: true }).first().waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.getByLabel("B01 available").click();
  await page.getByText("B01", { exact: true }).last().waitFor();
  await page.getByText("Driver view").click();
  await page.getByRole("img", { name: /Turn right into B01/ }).waitFor();
  await page.getByText("Bay map").click();
  assert.equal(
    await page.getByLabel("B01 available").getAttribute("aria-pressed"),
    "true",
  );
  console.log("Browser flow passed");
} finally {
  await browser.close();
}
