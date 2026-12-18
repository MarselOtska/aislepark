import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
export function fee(ms, rate, free) {
  return Math.ceil(Math.max(0, ms - free * 60000) / 3600000) * rate;
}
export function lot(file, now = Date.now(), seed = false) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY,plate TEXT,bay INTEGER,entered INTEGER,closed INTEGER,cents INTEGER,paid INTEGER,rate INTEGER,free INTEGER);
 CREATE TABLE IF NOT EXISTS checkout(ticket TEXT PRIMARY KEY, session TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS claims(ticket TEXT PRIMARY KEY, claimed INTEGER);
 CREATE UNIQUE INDEX IF NOT EXISTS active_plate ON tickets(plate) WHERE closed IS NULL;
 CREATE UNIQUE INDEX IF NOT EXISTS active_bay ON tickets(bay) WHERE closed IS NULL;`);
  const add = db.prepare(
    "INSERT INTO tickets VALUES(?,?,?,?,NULL,NULL,NULL,?,?)",
  );
  const rate = Number(process.env.RATE_CENTS ?? 350),
    free = Number(process.env.FREE_MINUTES ?? 15);
  if (
    ![rate, free].every((x) => Number.isSafeInteger(x) && x >= 0 && x <= 100000)
  )
    throw Error("Invalid tariff");
  if (seed && !db.prepare("SELECT 1 FROM tickets LIMIT 1").get()) {
    for (const i of [1, 3, 4, 6, 8, 9, 12, 14, 15, 17, 20, 21, 23, 24])
      add.run(randomUUID(), "EV" + (7300 + i), i, now - i * 390000, rate, free);
  }
  function change({ action, plate, bay, id }) {
    db.exec("BEGIN IMMEDIATE");
    try {
      if (action === "pay") {
        if (
          !db
            .prepare(
              "UPDATE tickets SET paid=? WHERE id=? AND closed IS NOT NULL AND paid IS NULL",
            )
            .run(now, id).changes
        )
          throw Error("No outstanding balance");
      } else {
        if (typeof plate !== "string" || !/^[A-Z0-9]{3,10}$/.test(plate))
          throw Error("Use 3–10 letters or numbers");
        const active = db
          .prepare("SELECT * FROM tickets WHERE plate=? AND closed IS NULL")
          .get(plate);
        if (action === "enter") {
          if (active) throw Error("Plate already parked");
          if (
            !Number.isInteger(bay) ||
            bay < 1 ||
            bay > 24 ||
            db
              .prepare("SELECT 1 FROM tickets WHERE bay=? AND closed IS NULL")
              .get(bay)
          )
            throw Error("Choose an available space");
          add.run(randomUUID(), plate, bay, now, rate, free);
        } else if (action === "exit") {
          if (!active) throw Error("No active ticket for this plate");
          const cents = fee(now - active.entered, active.rate, active.free);
          db.prepare(
            "UPDATE tickets SET closed=?,cents=?,paid=? WHERE id=?",
          ).run(now, cents, cents ? null : now, active.id);
        } else throw Error("Invalid operation");
      }
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return {
    change,
    session(id) {
      return db.prepare("SELECT session FROM checkout WHERE ticket=?").get(id)
        ?.session;
    },
    saveSession(id, session) {
      db.prepare(
        "INSERT INTO checkout VALUES(?,?) ON CONFLICT(ticket) DO UPDATE SET session=excluded.session",
      ).run(id, session);
    },
    settle(id, session, amount) {
      const updated = db
        .prepare(
          `UPDATE tickets SET paid=COALESCE(paid,?) WHERE id=? AND closed IS NOT NULL AND cents=? AND cents>0 AND EXISTS(SELECT 1 FROM checkout WHERE ticket=tickets.id AND session=?)`,
        )
        .run(now, id, amount, session);
      if (!updated.changes) throw Error("Invalid settlement");
    },
    claim(plate, id) {
      if (typeof plate !== "string" || typeof id !== "string") return false;
      return !!db
        .prepare(
          `INSERT OR IGNORE INTO claims(ticket,claimed)
      SELECT id,? FROM tickets WHERE id=? AND plate=? AND closed IS NOT NULL AND paid BETWEEN ? AND ?
      AND NOT EXISTS(SELECT 1 FROM tickets newer WHERE newer.plate=tickets.plate AND newer.entered>tickets.entered)`,
        )
        .run(now, id, plate, now - 120000, now).changes;
    },
    close: () => db.close(),
    snapshot: () => ({
      now,
      rate,
      free,
      tickets: db.prepare("SELECT * FROM tickets ORDER BY entered DESC").all(),
    }),
  };
}
