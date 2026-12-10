import { getSql, TONIGHT_ID } from "./db";

/** All sample data in one place; every value is clearly labelled as sample. */
export const SAMPLE = {
  mosqueName: "Sample Masjid, Toronto",
  maghribTime: "6:04 PM", // fixed sample time (matches the design), not a live prayer-times lookup
  baseGuests: 120, // stands in for the sample crowd; real check-ins add to it
  mosquePlates: 50,
  pledges: [
    // Shown as "(sample)" on screen through is_sample.
    { firstName: "Aisha", plates: 10, minutesAgo: 40 },
    { firstName: "Yusuf", plates: 20, minutesAgo: 25 },
  ],
} as const;

/** Today's date in Toronto, as YYYY-MM-DD. */
function torontoToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());
}

/** Creates the tables if they are missing. Safe to run any number of times. */
export async function ensureSchema(): Promise<void> {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS events (
      id            integer PRIMARY KEY,
      mosque_name   text    NOT NULL,
      event_date    date    NOT NULL,
      maghrib_time  text    NOT NULL,
      base_guests   integer NOT NULL CHECK (base_guests >= 0),
      mosque_plates integer NOT NULL CHECK (mosque_plates >= 0)
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS checkins (
      id         bigserial   PRIMARY KEY,
      event_id   integer     NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      device_id  text        NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (event_id, device_id)
    )`;
  await sql`
    CREATE TABLE IF NOT EXISTS pledges (
      id         bigserial   PRIMARY KEY,
      event_id   integer     NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      first_name text        NOT NULL,
      plates     integer     NOT NULL CHECK (plates > 0),
      is_sample  boolean     NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now()
    )`;
}

/** Restores tonight to the sample state (120 coming, 50 + 30 plates, so short 40). */
export async function resetDemo(): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  const [p1, p2] = SAMPLE.pledges;
  await sql.transaction([
    sql`
      INSERT INTO events (id, mosque_name, event_date, maghrib_time, base_guests, mosque_plates)
      VALUES (${TONIGHT_ID}, ${SAMPLE.mosqueName}, ${torontoToday()}, ${SAMPLE.maghribTime},
              ${SAMPLE.baseGuests}, ${SAMPLE.mosquePlates})
      ON CONFLICT (id) DO UPDATE SET
        mosque_name   = EXCLUDED.mosque_name,
        event_date    = EXCLUDED.event_date,
        maghrib_time  = EXCLUDED.maghrib_time,
        base_guests   = EXCLUDED.base_guests,
        mosque_plates = EXCLUDED.mosque_plates`,
    sql`DELETE FROM checkins WHERE event_id = ${TONIGHT_ID}`,
    sql`DELETE FROM pledges  WHERE event_id = ${TONIGHT_ID}`,
    sql`
      INSERT INTO pledges (event_id, first_name, plates, is_sample, created_at) VALUES
        (${TONIGHT_ID}, ${p1.firstName}, ${p1.plates}, true, now() - make_interval(mins => ${p1.minutesAgo})),
        (${TONIGHT_ID}, ${p2.firstName}, ${p2.plates}, true, now() - make_interval(mins => ${p2.minutesAgo}))`,
  ]);
}
