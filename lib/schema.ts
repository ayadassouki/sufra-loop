import { getSql } from "./db";

/** Used only when the database has no month yet. Demo dates: it isn't really Ramadan. */
const FIRST_SEASON = { mosqueName: "Sample Masjid, Toronto", startDate: "2026-12-07", days: 30 };

/**
 * Creates the tables for Ramadan nights. Only adds: it never changes or deletes anything,
 * and is safe to run again. The first version's tables (events, checkins, pledges) are left alone.
 */
export async function ensureSchema(): Promise<void> {
  const sql = getSql();
  await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(727001)`, // one setup at a time
    sql`
      CREATE TABLE IF NOT EXISTS season (
        id          integer PRIMARY KEY CHECK (id = 1),
        mosque_name text    NOT NULL,
        start_date  date    NOT NULL,
        days        integer NOT NULL CHECK (days IN (29, 30))
      )`,
    // A night only needs a row once an organizer has changed something.
    sql`
      CREATE TABLE IF NOT EXISTS nights (
        night_date    date    PRIMARY KEY,
        maghrib_time  text,
        estimate      integer CHECK (estimate > 0),
        mosque_plates integer NOT NULL DEFAULT 0 CHECK (mosque_plates >= 0)
      )`,
    sql`
      CREATE TABLE IF NOT EXISTS rsvps (
        id                bigserial   PRIMARY KEY,
        night_date        date        NOT NULL,
        device_id         text        NOT NULL,
        party_size        integer     NOT NULL CHECK (party_size BETWEEN 1 AND 15),
        cancelled_at      timestamptz,
        archived_at       timestamptz,
        legacy_checkin_id bigint      UNIQUE,
        created_at        timestamptz NOT NULL DEFAULT now(),
        updated_at        timestamptz NOT NULL DEFAULT now()
      )`,
    // One RSVP per device per night. Cleared (archived) rows don't count.
    sql`
      CREATE UNIQUE INDEX IF NOT EXISTS rsvps_one_per_device
        ON rsvps (night_date, device_id) WHERE archived_at IS NULL`,
    sql`
      CREATE TABLE IF NOT EXISTS night_pledges (
        id               bigserial   PRIMARY KEY,
        night_date       date        NOT NULL,
        first_name       text        NOT NULL,
        plates           integer     NOT NULL CHECK (plates > 0),
        request_id       uuid        UNIQUE,
        archived_at      timestamptz,
        legacy_pledge_id bigint      UNIQUE,
        created_at       timestamptz NOT NULL DEFAULT now()
      )`,
    sql`CREATE INDEX IF NOT EXISTS night_pledges_by_night ON night_pledges (night_date) WHERE archived_at IS NULL`,
    // What "Clear this night" removed, so it can be restored.
    sql`
      CREATE TABLE IF NOT EXISTS night_clears (
        id         bigserial   PRIMARY KEY,
        night_date date        NOT NULL,
        cleared_at timestamptz NOT NULL DEFAULT now(),
        previous   jsonb       NOT NULL
      )`,
    sql`
      CREATE TABLE IF NOT EXISTS passcode_attempts (
        id           bigserial   PRIMARY KEY,
        client_hash  text        NOT NULL,
        attempted_at timestamptz NOT NULL DEFAULT now()
      )`,
    sql`CREATE INDEX IF NOT EXISTS passcode_attempts_by_client ON passcode_attempts (client_hash, attempted_at)`,
    sql`
      INSERT INTO season (id, mosque_name, start_date, days)
      VALUES (1, ${FIRST_SEASON.mosqueName}, ${FIRST_SEASON.startDate}, ${FIRST_SEASON.days})
      ON CONFLICT (id) DO NOTHING`,
  ]);
}

/**
 * Copies what people really entered in the first version into the new tables.
 * Sample rows are skipped, and so are organizer values still at their sample defaults.
 * Safe to run again: rows already copied (even if cleared or cancelled since) are skipped.
 */
export async function copyFirstVersion(): Promise<{ rsvps: number; pledges: number } | null> {
  const sql = getSql();
  const [{ found }] = await sql`SELECT to_regclass('events') IS NOT NULL AS found`;
  if (!found) return null;
  const [, rsvps, pledges] = (await sql.transaction([
    sql`
      INSERT INTO nights (night_date, maghrib_time, estimate, mosque_plates)
      SELECT event_date,
             nullif(maghrib_time, '6:04 PM'),
             nullif(nullif(expected_guests, 120), 0),
             CASE WHEN mosque_plates = 50 THEN 0 ELSE mosque_plates END
      FROM events
      ON CONFLICT DO NOTHING`,
    sql`
      INSERT INTO rsvps (night_date, device_id, party_size, legacy_checkin_id, created_at, updated_at)
      SELECT (created_at AT TIME ZONE 'America/Toronto')::date, device_id, 1, id, created_at, created_at
      FROM checkins WHERE NOT is_sample
      ON CONFLICT DO NOTHING RETURNING id`,
    sql`
      INSERT INTO night_pledges (night_date, first_name, plates, legacy_pledge_id, created_at)
      SELECT (created_at AT TIME ZONE 'America/Toronto')::date, first_name, plates, id, created_at
      FROM pledges WHERE NOT is_sample
      ON CONFLICT DO NOTHING RETURNING id`,
  ])) as unknown[][];
  return { rsvps: rsvps.length, pledges: pledges.length };
}
