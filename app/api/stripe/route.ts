import { mode, openLot, settle, stripeClient } from "../../../integrations.mjs";
export async function POST(req: Request) {
  const m = mode();
  if (m === "demo") return new Response(null, { status: 404 });
  if (Number(req.headers.get("content-length") ?? Infinity) > 262144)
    return new Response(null, { status: 413 });
  let event;
  try {
    event = stripeClient().webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") ?? "",
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch {
    return new Response(null, { status: 400 });
  }
  const service = openLot(m);
  try {
    settle(service, event, m);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 409 });
  } finally {
    service.close();
  }
}
