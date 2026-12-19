import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { createServer } from "node:net";

const probe = createServer();
probe.listen(3187, "127.0.0.1");
await once(probe, "listening");
await new Promise((resolve) => probe.close(resolve));

const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3187"],
  {
    stdio: "inherit",
    env: { ...process.env, PARK_MODE: "demo", CAPTURE_DEMO: "no" },
  },
);
const stopped = once(child, "exit");
try {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (child.exitCode !== null) throw Error("Console failed to start");
    const result = await fetch("http://127.0.0.1:3187/api/lot", {
      signal: AbortSignal.timeout(2000),
    }).catch(() => null);
    if (result?.ok) {
      const snapshot = await result.json();
      if (snapshot.mode !== "demo" || snapshot.secured)
        throw Error("Expected an isolated demo checkout");
      break;
    }
    if (attempt === 59) throw Error("Console did not become ready");
    await delay(250);
  }
  delete process.env.CAPTURE_DEMO;
  await import("./flow.browser.mjs");
} finally {
  child.kill();
  await stopped;
}
