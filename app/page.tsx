"use client";
import { useEffect, useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import Drive from "./Drive";
import Lenis from "lenis";
import {
  ArrowUpRight,
  Download,
  Zap,
  MapPin,
  MoveRight,
  ParkingSquare,
  Navigation,
  Check,
} from "lucide-react";
type Ticket = {
  id: string;
  plate: string;
  bay: number;
  entered: number;
  closed: number | null;
  cents: number | null;
  paid: number | null;
  rate: number;
  free: number;
};
let token = "";
type Data = {
  mode: "demo" | "test" | "live";
  secured: boolean;
  now: number;
  rate: number;
  free: number;
  tickets: Ticket[];
};
const client = new QueryClient();
const label = (i: number) =>
  "ABCD"[Math.floor((i - 1) / 6)] + "0" + (((i - 1) % 6) + 1);
const money = (n: number) => "$" + (n / 100).toFixed(2);
const time = (n: number) =>
  new Date(n).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
async function request(body?: object): Promise<Data> {
  const r = await fetch(
    "/api/lot",
    body
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify(body),
        }
      : { headers: { Authorization: "Bearer " + token } },
  );
  if (r.status === 401) throw Error("Sign in required");
  if (!r.ok)
    throw Error(
      (await r.json().catch(() => ({}))).error || "Garage unavailable",
    );
  const data = await r.json();
  if (data.url) {
    window.location.assign(data.url);
    throw Error("Opening Stripe Checkout…");
  }
  return data;
}
export default function Page() {
  return (
    <QueryClientProvider client={client}>
      <Garage />
    </QueryClientProvider>
  );
}
function Garage() {
  const {
    data: d,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["lot"],
    queryFn: () => request(),
    retry: false,
    refetchInterval: (q) =>
      q.state.error?.message === "Sign in required" ? false : 5000,
  });
  const [drive, showDrive] = useState(false);
  const [bay, select] = useState(2),
    [plate, set] = useState(""),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [search, filter] = useState("");
  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const l = new Lenis({ autoRaf: true, anchors: true });
      return () => l.destroy();
    }
  }, []);
  if (error?.message === "Sign in required")
    return (
      <main>
        <section
          className="panel"
          style={{ maxWidth: 460, margin: "12vh auto" }}
        >
          <h3>Operator sign in</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              token = String(new FormData(e.currentTarget).get("token"));
              refetch();
            }}
          >
            <label>
              Access token
              <input
                name="token"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            <button>Sign in</button>
            {token && (
              <p role="alert">Access denied. Check your operator token.</p>
            )}
          </form>
        </section>
      </main>
    );
  if (!d)
    return (
      <main role="status">
        {isError
          ? "Garage offline. Check the local server."
          : "Connecting to garage…"}
      </main>
    );
  const active = d.tickets.filter((t) => !t.closed),
    ticket = active.find((t) => t.bay === bay);
  const count = 24 - active.length;
  async function submit(action: string, id?: string) {
    wait(true);
    try {
      await client.cancelQueries({ queryKey: ["lot"] });
      const result = await request({
        action,
        plate: ticket?.plate ?? plate,
        bay,
        id,
      });
      client.setQueryData(["lot"], result);
      const row = result.tickets.find((t) =>
        id ? t.id === id : t.plate === (ticket?.plate ?? plate),
      );
      say(
        action === "enter"
          ? "Ticket issued · " + row?.id.slice(0, 8)
          : action === "exit"
            ? "Exit recorded · " + money(row?.cents ?? 0)
            : "Payment recorded",
      );
      set("");
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const x = 150 + ((bay - 1) % 6) * 88,
    y = bay <= 12 ? 148 : 365;
  const csv = [
    "token,plate,bay,entry_utc,exit_utc,fee_cents,paid_utc",
    ...d.tickets.map((t) =>
      [
        t.id,
        t.plate,
        label(t.bay),
        new Date(t.entered).toISOString(),
        t.closed ? new Date(t.closed).toISOString() : "",
        t.cents,
        t.paid ? new Date(t.paid).toISOString() : "",
      ].join(","),
    ),
  ].join("\n");
  return (
    <main>
      <header>
        <strong>
          <ParkingSquare color="#d6ff28" size={35} />
          aislepark
        </strong>
        <nav>
          <a href="#floor">Floor plan</a>
          <a href="#log">Tickets</a>
          <a href="#guide">Guide</a>
        </nav>
        <small>
          <i />
          {isError
            ? "Offline"
            : d.mode === "demo"
              ? "Local demo"
              : d.mode === "live"
                ? "Live payments"
                : "Stripe test"}
          {d.secured && (
            <button
              style={{ padding: 6, fontSize: 13, margin: 0, width: "auto" }}
              onClick={() => {
                token = "";
                location.reload();
              }}
            >
              Sign out
            </button>
          )}
        </small>
      </header>
      <section className="title" id="floor">
        <div>
          <small>
            <MapPin size={15} />
            Harbor Garage / Level 01
          </small>
          <h1>Parking overview</h1>
        </div>
        <div className="tariff">
          {money(d.rate)} / started hour · {d.free} min free
        </div>
      </section>
      <div className="grid">
        <article>
          <div className="bar">
            <b>Level 01</b>
            <div className="views">
              <button aria-pressed={!drive} onClick={() => showDrive(false)}>
                Bay map
              </button>
              <button aria-pressed={drive} onClick={() => showDrive(true)}>
                <Navigation size={15} />
                Driver view
              </button>
            </div>
          </div>
          {drive ? (
            <Drive name={label(bay)} bay={bay} />
          ) : (
            <svg
              viewBox="0 0 720 510"
              aria-label="Interactive garage plan"
              className="map"
            >
              <defs>
                <pattern
                  id="stripes"
                  patternUnits="userSpaceOnUse"
                  width="17"
                  height="17"
                  patternTransform="rotate(-42)"
                >
                  <rect width="17" height="17" fill="#121916" />
                  <rect width="7" height="17" fill="#455328" />
                </pattern>
              </defs>
              <path
                d="M25 35H695V475H25V175M25 120V35"
                stroke="#525754"
                strokeWidth="5"
                fill="none"
              />
              <path
                d="M32 148H675M72 365H675M72 148V365"
                stroke="#666b68"
                strokeDasharray="12 10"
                fill="none"
                strokeWidth="2"
              />
              <path
                className="route"
                d={`M5 148 H72 V${y} H${x} V${[87, 207, 305, 425][Math.floor((bay - 1) / 6)]}`}
                fill="none"
                stroke="#d6ff28"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <text x="34" y="106" fill="white" fontSize="13">
                IN →
              </text>
              {Array.from({ length: 24 }, (_, j) => {
                const i = j + 1,
                  occupied = active.some((t) => t.bay === i);
                return (
                  <g
                    key={i}
                    role="button"
                    aria-label={
                      label(i) + (occupied ? " parked" : " available")
                    }
                    aria-pressed={i === bay}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (["Enter", " "].includes(e.key)) {
                        e.preventDefault();
                        select(i);
                        say("");
                      }
                    }}
                    onClick={() => {
                      select(i);
                      say("");
                    }}
                    transform={`translate(${112 + (j % 6) * 88} ${[43, 163, 261, 380][Math.floor(j / 6)]})`}
                  >
                    <rect
                      width="76"
                      height="90"
                      rx="8"
                      fill={
                        i === bay
                          ? "#d6ff28"
                          : occupied
                            ? "url(#stripes)"
                            : "#10171b"
                      }
                      stroke={i === bay ? "#d6ff28" : "#575c58"}
                      strokeDasharray={occupied ? "" : "5 3"}
                    />
                    {occupied ? (
                      <g transform="translate(16 6)">
                        <rect
                          x="-3"
                          y="14"
                          width="50"
                          height="5"
                          rx="2"
                          fill="#141615"
                        />
                        <rect
                          width="44"
                          height="78"
                          rx="14"
                          fill={
                            ["#959e9f", "#e3e3da", "#838b99", "#555f62"][i % 4]
                          }
                        />
                        <path
                          d="M5 16Q22 9 39 16L35 29H9ZM6 62L10 53H34L38 62Q22 68 6 62M4 22L8 32V50L4 57M40 22L36 32V50L40 57"
                          fill="#23282a"
                        />
                        <path
                          d="M6 71h8m16 0h8"
                          stroke="#ff785f"
                          strokeWidth="3"
                        />
                      </g>
                    ) : (
                      <text
                        x="38"
                        y="51"
                        textAnchor="middle"
                        fill={i === bay ? "#10150c" : "#ddd"}
                        fontSize="18"
                      >
                        {label(i)}
                      </text>
                    )}
                    {i <= 6 && (
                      <path
                        d="M65 6L57 17H63L60 25L70 13H64Z"
                        fill={i === bay ? "black" : "#d6ff28"}
                      />
                    )}
                  </g>
                );
              })}
            </svg>
          )}
          <div className="bar">
            <span>
              <Navigation size={16} /> {drive ? "Route preview" : "Entrance"}{" "}
              <MoveRight size={16} /> {label(bay)}
            </span>
            <span>
              {6 - active.filter((t) => t.bay <= 6).length} EV bays free
            </span>
          </div>
        </article>
        <aside>
          <div className="meter">
            <div>
              <small>Available spaces</small>
              <h2>
                {count}
                <em> / 24</em>
              </h2>
            </div>
            <div
              className="dial"
              style={{
                background: `conic-gradient(#d6ff28 ${(active.length / 24) * 100}%,#ffffff18 0)`,
              }}
            >
              <b>{Math.round((active.length / 24) * 100)}%</b>
            </div>
          </div>
          <div className="panel">
            <small>{ticket ? "Parked vehicle" : "Selected space"}</small>
            <h2>
              {label(bay)} {bay <= 6 && <Zap />}
            </h2>
            <p>
              {bay <= 6 ? "EV bay · Type 2" : "Standard bay"} ·{" "}
              {ticket ? "Since " + time(ticket.entered) : "Available"}
            </p>
            <div className="guidance">
              <Navigation size={19} />
              <div>
                <b>
                  {bay <= 12 ? "First" : "Second"} aisle ·{" "}
                  {Math.floor((bay - 1) / 6) % 2 === 0 ? "left" : "right"} side
                </b>
                <small>
                  Space {((bay - 1) % 6) + 1} of 6 from the aisle entrance
                </small>
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(ticket ? "exit" : "enter");
              }}
            >
              <label>
                License plate
                <input
                  required
                  pattern="[A-Z0-9]{3,10}"
                  maxLength={10}
                  placeholder="DEMO42"
                  value={ticket?.plate ?? plate}
                  readOnly={!!ticket}
                  onChange={(e) => set(e.target.value.toUpperCase())}
                />
              </label>
              <button disabled={busy || isError}>
                {ticket ? "Record exit" : "Issue ticket"}
                <ArrowUpRight />
              </button>
            </form>
            <div role="status">{msg}</div>
          </div>
        </aside>
      </div>
      <section id="log">
        {msg && <p aria-live="polite">{msg}</p>}
        <div className="bar">
          <h3>Ticket history</h3>
          <a
            download="tickets.csv"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
          >
            <Download size={17} /> Export CSV
          </a>
        </div>
        <input
          aria-label="Search tickets"
          placeholder="Search plate or token"
          value={search}
          onChange={(e) => filter(e.target.value)}
        />
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Plate",
                  "Bay",
                  "Entry",
                  "Exit",
                  "Duration",
                  "Fee",
                  "Status",
                  "Token",
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.tickets
                .filter((t) =>
                  (t.plate + t.id).toLowerCase().includes(search.toLowerCase()),
                )
                .map((t) => (
                  <tr key={t.id}>
                    <td>{t.plate}</td>
                    <td>{label(t.bay)}</td>
                    <td title={new Date(t.entered).toLocaleString()}>
                      {time(t.entered)}
                    </td>
                    <td>{t.closed ? time(t.closed) : "—"}</td>
                    <td>
                      {Math.floor(((t.closed ?? d.now) - t.entered) / 60000)}{" "}
                      min
                    </td>
                    <td>{t.cents === null ? "—" : money(t.cents)}</td>
                    <td>
                      {!t.closed ? (
                        "Parked"
                      ) : t.paid ? (
                        t.cents ? (
                          "Paid"
                        ) : (
                          "Free"
                        )
                      ) : (
                        <button
                          disabled={busy}
                          onClick={() =>
                            submit(d.mode === "demo" ? "pay" : "checkout", t.id)
                          }
                        >
                          <Check size={15} />{" "}
                          {d.mode === "demo"
                            ? "Mark paid"
                            : d.mode === "test"
                              ? "Test checkout"
                              : "Pay with Stripe"}
                        </button>
                      )}
                    </td>
                    <td title={t.id}>{t.id.slice(0, 8)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
      <footer id="guide">
        <h3>Using the console</h3>
        <p>
          Select an empty bay and enter a fictional plate. Select a parked car
          to record its exit.{" "}
          {d.mode === "demo"
            ? "Mark paid only simulates settlement."
            : "Sign back in after checkout. Settlement requires a verified Stripe event."}{" "}
          The ring shows occupancy.
        </p>
        <details>
          <summary>Privacy & terms</summary>
          <p>
            This console stores plates, timestamps and payment flags on this
            computer until its database is deleted. CSV copies persist
            separately.{" "}
            {d.mode === "demo"
              ? "Use synthetic data only. No payment processing or gate authorization."
              : "Stripe receives the visit token and fee. A configured controller may request an exit authorization."}{" "}
            No charging telemetry or live positioning. Provided as is under MIT.
          </p>
        </details>
      </footer>
    </main>
  );
}
