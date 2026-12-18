import { test } from "node:test";
import assert from "node:assert/strict";
import { mode, role, settle, checkout } from "../integrations.mjs";
import { lot } from "../lot.mjs";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const key = () => randomBytes(32).toString("hex");
test("roles fail closed and live requires explicit enablement", () => {
  const env = { OPERATOR_TOKEN: key(), CAMERA_TOKEN: key(), GATE_TOKEN: key() };
  assert.equal(role("", env), null);
  for (const name of ["OPERATOR", "CAMERA", "GATE"])
    assert.equal(
      role("Bearer " + env[name + "_TOKEN"], env),
      name.toLowerCase(),
    );
  assert.throws(() => mode({ ...env, GATE_TOKEN: env.CAMERA_TOKEN }));
  assert.throws(() => mode({ ...env, PARK_MODE: "live" }));
  assert.throws(() => mode({ OPERATOR_TOKEN: "" }));
});
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "garage-"));
  const file = join(dir, "lot");
  t.after(() => rmSync(dir, { recursive: true }));
  const start = lot(file, 1000);
  start.change({ action: "enter", bay: 1, plate: "TEST1" });
  start.close();
  const service = lot(file, 1000000);
  service.change({ action: "exit", plate: "TEST1" });
  t.after(() => service.close());
  return { service, file, ...service.snapshot().tickets[0] };
}
test("checkout reuses a session and signed-event payload must match amount, mode and ticket", async (t) => {
  const { service, id, cents } = fixture(t);
  const url = "https://checkout.stripe.com/example";
  const stripe = {
    checkout: {
      sessions: {
        create: async (input) => {
          assert.equal(input.line_items[0].price_data.unit_amount, cents);
          assert.equal(input.client_reference_id, id);
          return { url, id: "session" };
        },
        retrieve: async () => ({ url, status: "open" }),
      },
    },
  };
  for (let i = 0; i < 2; i++)
    assert.equal(await checkout(service, id, "http://localhost", stripe), url);
  const event = {
    type: "checkout.session.completed",
    livemode: false,
    data: {
      object: {
        mode: "payment",
        currency: "usd",
        payment_status: "paid",
        client_reference_id: id,
        id: "session",
        amount_total: cents,
      },
    },
  };
  assert.throws(() => settle(service, event, "live"));
  for (const patch of [
    { amount_total: 1 },
    { id: "other" },
    { currency: "eur" },
    { payment_status: "unpaid" },
    { client_reference_id: "other" },
  ])
    assert.throws(() =>
      settle(
        service,
        { ...event, data: { object: { ...event.data.object, ...patch } } },
        "test",
      ),
    );
  assert.equal(service.claim("TEST1", id), false);
  settle(service, event, "test");
  settle(service, event, "test");
  assert.equal(service.claim("OTHER", id), false);
  assert.equal(service.claim("TEST1", id), true);
  assert.equal(service.claim("TEST1", id), false);
});
test("gate permission expires after two minutes", (t) => {
  const { service, file, id } = fixture(t);
  service.change({ action: "pay", id });
  const later = lot(file, 1120001);
  assert.equal(later.claim("TEST1", id), false);
  later.close();
});
