import { test } from "node:test";
import assert from "node:assert/strict";
import { lot, fee } from "../lot.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("grace and started hour boundaries", () => {
  assert.deepEqual(
    [0, 900000, 900001, 4500000, 4500001].map((ms) => fee(ms, 350, 15)),
    [0, 0, 350, 350, 700],
  );
});
test("conflicts roll back and plate matching survives restart", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "aisle-"));
  const file = join(dir, "test.sqlite");
  t.after(() => rmSync(dir, { recursive: true }));
  const a = lot(file, 1000);
  const entry = { action: "enter", plate: "EV123", bay: 1 };
  a.change(entry);
  for (const change of [
    { bay: 2 },
    { plate: "ABC" },
    { plate: "=BAD", bay: 2 },
    { plate: "ABC", bay: 25 },
    { action: "exit", plate: "UNKNOWN" },
  ])
    assert.throws(() => a.change({ ...entry, ...change }));
  a.close();
  const b = lot(file, 4501001);
  const id = b.snapshot().tickets[0].id;
  const pay = { action: "pay", id };
  assert.throws(() => b.change(pay));
  b.change({ ...entry, action: "exit" });
  assert.equal(b.snapshot().tickets[0].cents, 700);
  b.change(pay);
  assert.throws(() => b.change(pay));
  b.change(entry);
  assert.equal(b.snapshot().tickets.length, 2);
  b.close();
});
