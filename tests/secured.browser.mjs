import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import Stripe from "stripe";
const key = () => randomBytes(32).toString("hex");
const operator = key(),
  camera = key(),
  gate = key(),
  secret = "whsec_" + key();
const port = 3199;
const base = "http://127.0.0.1:" + port;
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  {
    env: {
      ...process.env,
      PARK_MODE: "test",
      OPERATOR_TOKEN: operator,
      CAMERA_TOKEN: camera,
      GATE_TOKEN: gate,
      STRIPE_SECRET_KEY: "sk_test_" + key(),
      STRIPE_WEBHOOK_SECRET: secret,
      FREE_MINUTES: "15",
    },
    stdio: "inherit",
  },
);
let browser;
try {
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw Error("Server failed");
    if (await fetch(base).catch(() => null)) break;
    await delay(250);
  }
  const request = (token, body) =>
    fetch(base + "/api/lot", {
      headers: {
        authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      method: body ? "POST" : "GET",
      body: JSON.stringify(body),
    });
  assert.equal((await request("wrong")).status, 401);
  assert.equal((await request(camera)).status, 403);
  assert.equal((await request(gate)).status, 403);
  assert.equal((await request(operator, { action: "pay" })).status, 403);
  const plate = key().slice(0, 8).toUpperCase();
  const entry = await request(camera, { action: "enter", bay: 2, plate });
  assert.equal(entry.status, 200);
  const { id } = await entry.json();
  assert(id);
  const claim = { action: "claim", id, plate };
  assert.equal((await (await request(gate, claim)).json()).matched, false);
  assert.equal((await request(camera, { action: "exit", plate })).status, 200);
  assert.deepEqual(await (await request(gate, claim)).json(), {
    authorized: false,
    matched: true,
    simulation: true,
  });
  assert.equal((await (await request(gate, claim)).json()).matched, false);
  const payload = JSON.stringify({ type: "ping" });
  const signature = Stripe.webhooks.generateTestHeaderString({
    payload,
    secret,
  });
  const webhook = (body) =>
    fetch(base + "/api/stripe", {
      method: "POST",
      body,
      headers: {
        "stripe-signature": signature,
        "content-type": "application/json",
      },
    });
  assert.equal((await webhook(payload + " ")).status, 400);
  assert.equal((await webhook(payload)).status, 204);
  browser = await chromium.launch();
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.goto(base);
  await page.getByLabel("Access token").fill(operator);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByText("Parking overview").waitFor();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByLabel("Access token").waitFor();
  console.log(
    "Authenticated browser, role boundaries, gate and webhook checks passed",
  );
} finally {
  await browser?.close();
  server.kill();
}
