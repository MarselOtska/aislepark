import {
  mode,
  role,
  openLot,
  checkout,
  stripeClient,
} from "../../../integrations.mjs";
async function handle(req: Request) {
  const host = req.headers.get("host") ?? "";
  if (
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
    (req.headers.has("x-forwarded-for") &&
      !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
        req.headers.get("x-forwarded-for")!,
      )) ||
    (req.headers.has("origin") &&
      req.headers.get("origin") !== "http://" + host)
  )
    return new Response(null, { status: 403 });
  const m = mode();
  const actor = role(req.headers.get("authorization"));
  if (!actor)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  if (actor !== "operator" && req.method !== "POST")
    return new Response(null, { status: 403 });
  let input:
    { action: string; plate: string; id: string; bay: number } | undefined;
  if (req.method === "POST") {
    if (
      req.headers.get("content-type") !== "application/json" ||
      Number(req.headers.get("content-length") ?? Infinity) > 512
    )
      return new Response(null, { status: 400 });
    try {
      input = await req.json();
    } catch {
      return new Response(null, { status: 400 });
    }
  }
  const service = openLot(m);
  try {
    if (actor === "gate") {
      if (input?.action !== "claim" || m === "demo")
        return new Response(null, { status: 403 });
      const approved = service.claim(input.plate, input.id);
      return Response.json(
        {
          authorized: approved && m === "live",
          simulation: m === "test",
          matched: approved,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (actor === "camera" && !["enter", "exit"].includes(input?.action ?? ""))
      return new Response(null, { status: 403 });
    if (input?.action === "checkout" && m !== "demo") {
      const url = await checkout(
        service,
        input.id,
        "http://" + host,
        stripeClient(),
      );
      return Response.json({ url });
    }
    if (input?.action === "pay" && m !== "demo")
      return new Response(null, { status: 403 });
    if (req.method === "POST") {
      if (!input) return new Response(null, { status: 400 });
      service.change(input);
    }
    if (actor === "camera") {
      const row = service
        .snapshot()
        .tickets.find((t) => t.plate === input?.plate);
      return Response.json({ id: row?.id });
    }
    return Response.json(
      { ...service.snapshot(), mode: m, secured: !!process.env.OPERATOR_TOKEN },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof Error &&
          /^(Choose|Use |Plate |No |Invalid operation)/.test(e.message)
            ? e.message
            : "Request failed",
      },
      { status: 409 },
    );
  } finally {
    service.close();
  }
}
export const GET = handle;
export const POST = handle;
