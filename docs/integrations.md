# Integration guide

## Choose a mode

Start with a disposable checkout on a trusted machine. The server binds to loopback. Keep the console private. Pass secrets from your process supervisor or a private environment file. Generate a different random token for each role with `openssl rand -hex 32`. Never use NEXT_PUBLIC_ for secrets.

| PARK_MODE | Database under .local | Settlement | Gate result |
|---|---|---|---|
| demo (default) | parking.sqlite | Manual simulation | Disabled |
| test | test.sqlite | Stripe sandbox | Simulation only |
| live | live.sqlite | Stripe live | One-time authorization |

OPERATOR_TOKEN enables a sign-in screen in demo mode and is mandatory in payment modes. The token stays in page memory. Refresh, checkout and sign-out require signing back in. This is shared operator access without individual user attribution or MFA. Anyone with filesystem access can still read SQLite.

CAMERA_TOKEN allows only entry and exit. Give the scanner this variable separately. It returns the associated ticket ID after submission. GATE_TOKEN allows only exit claims. Neither role can list visits. Each token must have 32–128 URL-safe characters. Leave unused roles unset.

## Stripe test run

1. Set PARK_MODE to test, configure OPERATOR_TOKEN and supply the Stripe sandbox STRIPE_SECRET_KEY. Use the same hostname throughout checkout.
2. With the Stripe CLI authorized to your sandbox, run `stripe listen --events checkout.session.completed --forward-to http://127.0.0.1:3000/api/stripe`. Supply the listener signing secret as STRIPE_WEBHOOK_SECRET. Restart the application with FREE_MINUTES set to 0.
3. Enter a fictional vehicle, wait a few seconds and record its exit. Choose Test checkout. Use a Stripe test card following the [Stripe testing guide](https://docs.stripe.com/testing). Return and sign back in. Confirm the paid flag after webhook delivery.
4. An unpaid visit reuses an open checkout. An expired session can be replaced. The browser redirect never marks a ticket paid. The raw body signature, environment, session, visit, currency and total must match. Review non-2xx webhook responses before replaying via Stripe. No card details or plate are sent by the app to Stripe.

Live requires PARK_MODE=live, matching live keys and ALLOW_LIVE_PAYMENTS=yes. A live deployment needs an approved TLS ingress restricted to POST /api/stripe, live endpoint signing secret and network isolation. The browser returns to the same loopback console, so this is an operator workstation flow. Refunds, disputes, failed delivery reconciliation, taxes, receipts and user-specific audit logs need operational procedures before launch. Do not expose the entire Next.js server. Test the integration in sandbox first.

## Controller contract

A trusted local controller imports authorize_exit from camera/gate.py and passes the full ticket UUID and independently observed normalized plate. Call only when the vehicle is present and staff have verified it. The controller sends POST /api/lot with a gate bearer token and JSON containing action claim, id and plate. A matching closed and settled visit may be claimed once within 120 seconds of payment. A newer visit invalidates the old claim. A free visit settles on exit. The controller must treat every failure and simulation as denial. Test mode returns matched for a qualifying claim with authorized false.

The application records logical exit before payment. Bay availability does not prove physical departure. There is no vehicle sensor, relay driver or anti-tailgating logic. The controller must enforce independent presence detection, safe clearance, obstruction protection, emergency egress and manual fallback. Never retry a lost authorization automatically. Resolve ambiguous outcomes on site.

## Local accuracy evaluation

Keep clips and manifests outside the repository. Create a CSV with a header of `file,plate` and one relative clip path and expected normalized plate per row. Run `.venv/bin/python camera/benchmark.py /private/path/manifest.csv`. The output counts correct reads, rejections and wrong reads without listing plates. Evaluate separate manifests for each lane, camera, lighting condition and plate format. Include lookalikes and partial occlusions. Review false matches separately from rejections. A synthetic smoke test cannot establish a field accuracy rate.

## Release evidence

The automated tests use fake Checkout responses, locally signed webhook bodies and synthetic records. They exercise token boundaries, signature rejection, fee matching, replays and expiration. No provider account, physical barrier or live vehicle was used. Obtain site approval and complete the [privacy checklist](privacy.md) before processing personal data.
