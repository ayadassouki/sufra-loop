/** What the API routes call. Everything is stored in Neon Postgres. */
import { getSql, TONIGHT_ID } from "./db";
import { ensureSchema, resetDemo, seedIfMissing } from "./seed";
import { readTonight } from "./tonight";
import type { Tonight } from "./types";

/** Missing table, missing column (older version), or no event row yet. */
const NOT_SET_UP = new Set(["42P01", "42703", "23503"]);

/** Creates or upgrades the tables, and adds the sample night only if there is no event. */
export async function setUpDatabase(): Promise<void> {
  await ensureSchema();
  await seedIfMissing();
}

/** Runs a query; on a new or older database, sets it up once and tries again. */
async function withSetup<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (!NOT_SET_UP.has(String((err as { code?: unknown } | null)?.code))) throw err;
    await setUpDatabase();
    return run();
  }
}

export async function getTonight(): Promise<Tonight> {
  const tonight = await withSetup(readTonight);
  if (tonight) return tonight;
  await setUpDatabase();
  const seeded = await readTonight();
  if (!seeded) throw new Error("Could not load tonight's event after setting up the database.");
  return seeded;
}

export async function addPledge(firstName: string, plates: number): Promise<Tonight> {
  await withSetup(
    () => getSql()`
      INSERT INTO pledges (event_id, first_name, plates)
      VALUES (${TONIGHT_ID}, ${firstName}, ${plates})`,
  );
  return getTonight();
}

/** One check-in per device: a repeat changes nothing and returns alreadyCheckedIn. */
export async function checkIn(
  deviceId: string,
): Promise<{ tonight: Tonight; alreadyCheckedIn: boolean }> {
  const rows = await withSetup(
    () => getSql()`
      INSERT INTO checkins (event_id, device_id)
      VALUES (${TONIGHT_ID}, ${deviceId})
      ON CONFLICT (event_id, device_id) DO NOTHING
      RETURNING id`,
  );
  return { tonight: await getTonight(), alreadyCheckedIn: rows.length === 0 };
}

/** Changes only the fields given. maghribTime is already in display form ("6:04 PM"). */
export async function updateTonight(changes: {
  expectedGuests?: number;
  mosquePlates?: number;
  maghribTime?: string;
}): Promise<Tonight> {
  await getTonight(); // makes sure there is an event to update
  await getSql()`
    UPDATE events SET
      expected_guests = coalesce(${changes.expectedGuests ?? null}::int, expected_guests),
      mosque_plates   = coalesce(${changes.mosquePlates ?? null}::int, mosque_plates),
      maghrib_time    = coalesce(${changes.maghribTime ?? null}::text, maghrib_time)
    WHERE id = ${TONIGHT_ID}`;
  return getTonight();
}

/** null when nothing was reset: not a demo, or already reset by someone else. */
export async function resetTonight(runId: string): Promise<Tonight | null> {
  return (await withSetup(() => resetDemo(runId))) ? getTonight() : null;
}
