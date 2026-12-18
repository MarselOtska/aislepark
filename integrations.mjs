import { timingSafeEqual, createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import Stripe from "stripe";
import { lot } from "./lot.mjs";

export function mode(env = process.env) {
  const m = env.PARK_MODE ?? "demo";
  if (!["demo", "test", "live"].includes(m)) throw Error("Invalid PARK_MODE");
  if (
    m !== "demo" &&
    (!env.STRIPE_SECRET_KEY?.startsWith("sk_" + m + "_") ||
      !env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_") ||
      !env.OPERATOR_TOKEN)
  )
    throw Error("Missing payment configuration");
  if (m === "live" && env.ALLOW_LIVE_PAYMENTS !== "yes")
    throw Error("Live payments disabled");
  const keys = [env.OPERATOR_TOKEN, env.CAMERA_TOKEN, env.GATE_TOKEN].filter(
    (x) => x !== undefined,
  );
  if (
    keys.some((k) => !/^[-_a-zA-Z0-9]{32,128}$/.test(k)) ||
    new Set(keys).size !== keys.length ||
    (keys.length && !env.OPERATOR_TOKEN)
  )
    throw Error("Invalid role credentials");
  return m;
}
export function role(header, env = process.env) {
  const digest = (x) => createHash("sha256").update(x).digest();
  for (const name of ["operator", "camera", "gate"]) {
    const token = env[name.toUpperCase() + "_TOKEN"];
    if (
      token &&
      timingSafeEqual(digest(header ?? ""), digest("Bearer " + token))
    )
      return name;
  }
  return env.OPERATOR_TOKEN ? null : "operator";
}
export function openLot(m) {
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  return lot(
    ".local/" + (m === "demo" ? "parking" : m) + ".sqlite",
    Date.now(),
    m === "demo",
  );
}
export function stripeClient() {
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    timeout: 8000,
    maxNetworkRetries: 1,
  });
}
export async function checkout(service, id, origin, stripe) {
  const ticket = service.snapshot().tickets.find((t) => t.id === id);
  if (!ticket?.closed || ticket.paid || !ticket.cents)
    throw Error("No outstanding balance");
  const previous = service.session(id);
  if (previous) {
    const old = await stripe.checkout.sessions.retrieve(previous);
    if (old.status === "open" && old.url) return old.url;
    if (old.status !== "expired") throw Error("Awaiting payment confirmation");
  }
  const result = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      payment_method_types: ["card"],
      client_reference_id: id,
      success_url: origin + "/#log",
      cancel_url: origin + "/#log",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: ticket.cents,
            product_data: { name: "Parking visit" },
          },
        },
      ],
    },
    { idempotencyKey: "parking-" + id + "-" + (previous ?? "initial") },
  );
  if (!result.url || !result.url.startsWith("https://checkout.stripe.com/"))
    throw Error("Unexpected checkout response");
  service.saveSession(id, result.id);
  return result.url;
}
export function settle(service, event, m) {
  if (event.type !== "checkout.session.completed") return;
  const s = event.data.object;
  if (
    m === "demo" ||
    event.livemode !== (m === "live") ||
    s.payment_status !== "paid" ||
    s.mode !== "payment" ||
    s.currency !== "usd" ||
    !s.client_reference_id ||
    !s.id
  )
    throw Error("Invalid settlement");
  service.settle(s.client_reference_id, s.id, s.amount_total);
}
