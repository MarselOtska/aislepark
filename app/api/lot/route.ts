import { lot } from "../../../lot.mjs";
import { mkdirSync } from "node:fs";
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
  let input;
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
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  const service = lot(".local/parking.sqlite", Date.now(), true);
  try {
    if (req.method === "POST") service.change(input);
    return Response.json(service.snapshot(), {
      headers: { "Cache-Control": "no-store" },
    });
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
