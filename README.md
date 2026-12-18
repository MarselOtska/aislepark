# Aislepark

A single-garage parking console with an optional computer vision input. Trace a path to a bay, issue a digital ticket, then match the returning vehicle and calculate the charge. Runs on your computer with fictional records.

![Aislepark showing 10 available spaces and a route to EV bay A02](docs/demo.png)

## Run locally

Use Node 24.13 or a newer 24.x release. From a fresh checkout run

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:3000. Use only fictional plates on a trusted, single-user machine. Do not expose this service through a tunnel, reverse proxy or shared network. The default demo is unauthenticated. Set OPERATOR_TOKEN to require sign-in.

1. Select an empty bay. The green line shows the path from the entrance. Row A has six simulated EV spaces.
2. Enter DEMO42 and issue a ticket. Search by plate or token in the history.
3. Select the car and record its exit. For a billable example, select a seeded vehicle such as D06 and record its exit. Mark paid records a flag only.
4. Export the entire history to CSV. Dates in the export are UTC. The console uses local time.

Set RATE_CENTS and FREE_MINUTES in the server environment before starting. Defaults are 350 US cents per started hour after 15 free minutes. A 75-minute visit costs $3.50. One second longer costs $7.00. Existing tickets retain the rate at entry.

[Camera setup and engineering guide](docs/engineering.md) · [Privacy, terms and commercial readiness](docs/privacy.md) · [MIT license](LICENSE)

## Verification

Run `npm run verify` for the domain, integration, camera and production build checks. For Chromium, run `npx playwright install chromium`, start a fresh build with `npm start -- -p 3187` and run `npm run browser` in another terminal. Run `npm run secured` for authenticated browser, webhook signature and controller tests on port 3199. Use a disposable checkout as these tests create tickets. The [CI template](docs/ci.yml.example) runs these checks without downloading vision weights. To enable it, copy it to .github/workflows/ci.yml and push with workflow permission.

## Scope of v0.2

[Integration guide](docs/integrations.md) covers operator authentication, isolated Stripe modes, signed events, single-use exit permissions and the local recognition benchmark.

The default demo simulates settlement. Live mode can charge real money and issue controller permissions. It is unvalidated in the field. The console does not sense charger status, locate phones, directly actuate gates or guarantee plate accuracy. Polling updates the console every five seconds. The route assumes a fixed one-floor layout. No customer data, model weights or third-party design assets are distributed.
