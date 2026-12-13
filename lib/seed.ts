import { getSql, TONIGHT_ID } from "./db";

/** All sample data in one place; every row it creates is marked is_sample. */
export const SAMPLE = {
  mosqueName: "Sample Masjid, Toronto",
  maghribTime: "6:04 PM", // fixed sample time (matches the design), not a live prayer-times lookup
  expectedGuests: 120,
  checkins: 120,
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

/**
 * Creates the tables, or upgrades older ones. Only ever adds or renames columns:
 * safe to run any number of times, and it never deletes data.
 */
export async function ensureSchema(): Promise<void> {
  const sql = getSql();
  await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(727001)`, // one setup at a time
    sql`
      CREATE TABLE IF NOT EXISTS events (
        id              integer PRIMARY KEY,
        mosque_name     text    NOT NULL,
        event_date      date    NOT NULL,
        maghrib_time    text    NOT NULL,
        expected_guests integer NOT NULL CHECK (expected_guests >= 0),
        mosque_plates   integer NOT NULL CHECK (mosque_plates >= 0),
        is_demo         boolean NOT NULL DEFAULT false,
        run_id          uuid    NOT NULL DEFAULT gen_random_uuid()
      )`,
    sql`
      CREATE TABLE IF NOT EXISTS checkins (
        id         bigserial   PRIMARY KEY,
        event_id   integer     NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        device_id  text        NOT NULL,
        is_sample  boolean     NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (event_id, device_id)
      )`,
    sql`
      CREATE TABLE IF NOT EXISTS pledges (
        id         bigserial   PRIMARY KEY,
        event_id   integer     NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        first_name text        NOT NULL,
        plates     integer     NOT NULL CHECK (plates > 0),
        is_sample  boolean     NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
    // Upgrade from the first version, which had base_guests and no demo flag.
    sql`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.columns
                   WHERE table_schema = current_schema() AND table_name = 'events' AND column_name = 'base_guests') THEN
          ALTER TABLE events RENAME COLUMN base_guests TO expected_guests;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                       WHERE table_schema = current_schema() AND table_name = 'events' AND column_name = 'is_demo') THEN
          ALTER TABLE events ADD COLUMN is_demo boolean NOT NULL DEFAULT false;
          UPDATE events SET is_demo = true WHERE mosque_name = 'Sample Masjid, Toronto';
        END IF;
      END $$`,
    sql`ALTER TABLE events   ADD COLUMN IF NOT EXISTS run_id uuid NOT NULL DEFAULT gen_random_uuid()`,
    sql`ALTER TABLE checkins ADD COLUMN IF NOT EXISTS is_sample boolean NOT NULL DEFAULT false`,
  ]);
}

const [p1, p2] = SAMPLE.pledges;

/** Adds the sample night only if there is no event yet. Never changes an existing one. */
export async function seedIfMissing(): Promise<void> {
  const sql = getSql();
  await sql`
    WITH ev AS (
      INSERT INTO events (id, mosque_name, event_date, maghrib_time, expected_guests, mosque_plates, is_demo)
      VALUES (${TONIGHT_ID}, ${SAMPLE.mosqueName}, ${torontoToday()}, ${SAMPLE.maghribTime},
              ${SAMPLE.expectedGuests}, ${SAMPLE.mosquePlates}, true)
      ON CONFLICT (id) DO NOTHING
      RETURNING id
    ), sample_pledges AS (
      INSERT INTO pledges (event_id, first_name, plates, is_sample, created_at)
      SELECT ev.id, v.name, v.plates, true, now() - make_interval(mins => v.mins)
      FROM ev, (VALUES (${p1.firstName}::text, ${p1.plates}::int, ${p1.minutesAgo}::int),
                       (${p2.firstName}::text, ${p2.plates}::int, ${p2.minutesAgo}::int)) AS v(name, plates, mins)
    )
    INSERT INTO checkins (event_id, device_id, is_sample)
    SELECT ev.id, 'sample-' || n, true FROM ev, generate_series(1, ${SAMPLE.checkins}::int) AS n`;
}

/**
 * Restores the sample night. Returns false, changing nothing, unless the event is
 * marked is_demo AND is still the run the caller was looking at.
 * Every statement repeats the is_demo check, so real data can't be erased.
 */
export async function resetDemo(runId: string): Promise<boolean> {
  const sql = getSql();
  const nextRun = crypto.randomUUID();
  const results = await sql.transaction([
    // Claim the reset first. This also makes simultaneous pledges and check-ins wait.
    sql`SELECT id FROM events WHERE id = ${TONIGHT_ID} FOR UPDATE`,
    sql`
      UPDATE events SET
        mosque_name     = ${SAMPLE.mosqueName},
        event_date      = ${torontoToday()},
        maghrib_time    = ${SAMPLE.maghribTime},
        expected_guests = ${SAMPLE.expectedGuests},
        mosque_plates   = ${SAMPLE.mosquePlates},
        run_id          = ${nextRun}::uuid
      WHERE id = ${TONIGHT_ID} AND is_demo AND run_id = ${runId}::uuid
      RETURNING id`,
    sql`
      DELETE FROM checkins c USING events e
      WHERE e.id = c.event_id AND e.id = ${TONIGHT_ID} AND e.is_demo AND e.run_id = ${nextRun}::uuid`,
    sql`
      DELETE FROM pledges p USING events e
      WHERE e.id = p.event_id AND e.id = ${TONIGHT_ID} AND e.is_demo AND e.run_id = ${nextRun}::uuid`,
    sql`
      INSERT INTO pledges (event_id, first_name, plates, is_sample, created_at)
      SELECT e.id, v.name, v.plates, true, now() - make_interval(mins => v.mins)
      FROM events e, (VALUES (${p1.firstName}::text, ${p1.plates}::int, ${p1.minutesAgo}::int),
                             (${p2.firstName}::text, ${p2.plates}::int, ${p2.minutesAgo}::int)) AS v(name, plates, mins)
      WHERE e.id = ${TONIGHT_ID} AND e.is_demo AND e.run_id = ${nextRun}::uuid`,
    sql`
      INSERT INTO checkins (event_id, device_id, is_sample)
      SELECT e.id, 'sample-' || n, true
      FROM events e, generate_series(1, ${SAMPLE.checkins}::int) AS n
      WHERE e.id = ${TONIGHT_ID} AND e.is_demo AND e.run_id = ${nextRun}::uuid`,
  ]);
  return (results[1] as unknown[]).length === 1;
}
