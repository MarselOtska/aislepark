# Aislepark

[Try the browser demo](https://marselotska.github.io/aislepark/#demo) · [Engineering case study](https://marselotska.github.io/aislepark/#engineering) · [Watch the walkthrough](https://marselotska.github.io/aislepark/walkthrough.mp4)

The public demo simulates a fictional visit in your browser. It never requests camera access or sends visits to the operator console. Refresh the page to reset.

A single-garage parking console with an optional computer vision input. Trace a path to a bay, issue a digital ticket, then match the returning vehicle and calculate the charge. Runs on your computer with fictional records.

![Aislepark showing 10 available spaces and a route to EV bay A02](docs/demo.png)

## Driver view

Select a bay, then switch to **Driver view** to preview the final turn. The illustration shows the aisle side and space number. It does not track the vehicle or use a live camera.

![Driver preview showing a left turn into C06](docs/drive.png)

### Mobile

<p>
  <img src="docs/phone-map.png" width="38%" alt="Mobile bay map and ticket entry for A02">
  <img src="docs/phone-drive.png" width="38%" alt="Mobile driver preview for the same EV bay">
</p>

### Operator screens

| Record an exit | Review ticket history |
| --- | --- |
| [![Occupied bay D06 with exit action](docs/exit.png)](docs/exit.png) | [![Ticket history with fees and payment status](docs/tickets.png)](docs/tickets.png) |

All six screenshots show the running app with fictional records. The original interface draws on [Park Smarter](https://dribbble.com/shots/27865855-Park-Smarter-Smart-Car-Parking-Indoor-Navigation-App), [NOVA](https://dribbble.com/shots/27756185-NOVA-Smart-EV-Companion-Dashboard), [AmazingUI](https://dribbble.com/shots/27012903-Automotive-EV-HMI-Design-Car-Cluster-ADAS-by-AmazingUI) and [Nerio](https://dribbble.com/shots/27969549-Nerio-Automotive-HMI-EV-Car-Drive-Display).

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
