import { getSql, TONIGHT_ID } from "./db";
import { resetDemo } from "./seed";
import { computeTotals } from "./totals";
import type { Pledge, Tonight } from "./types";

type EventRow = {
  mosque_name: string;
  event_date: string;
  maghrib_time: string;
  base_guests: number;
  mosque_plates: number;
  checkins: number;
  pledged: number;
};

type PledgeRow = {
  id: string;
  first_name: string;
  plates: number;
  is_sample: boolean;
  created_at: string;
};

async function readTonight(): Promise<Tonight | null> {
  const sql = getSql();
  // One read-only transaction, so the totals and the pledge list always agree.
  const [events, pledges] = (await sql.transaction(
    [
      sql`
        SELECT e.mosque_name,
               e.event_date::text AS event_date,
               e.maghrib_time,
               e.base_guests,
               e.mosque_plates,
               (SELECT count(*)::int FROM checkins c WHERE c.event_id = e.id) AS checkins,
               (SELECT coalesce(sum(p.plates), 0)::int FROM pledges p WHERE p.event_id = e.id) AS pledged
        FROM events e
        WHERE e.id = ${TONIGHT_ID}`,
      sql`
        SELECT id::text, first_name, plates, is_sample, created_at::text
        FROM pledges
        WHERE event_id = ${TONIGHT_ID}
        ORDER BY created_at DESC, id DESC
        LIMIT 50`,
    ],
    { readOnly: true, isolationLevel: "RepeatableRead" },
  )) as [EventRow[], PledgeRow[]];

  const e = events[0];
  if (!e) return null;

  const totals = computeTotals({
    baseGuests: e.base_guests,
    checkins: e.checkins,
    mosquePlates: e.mosque_plates,
    pledged: e.pledged,
  });

  return {
    mosqueName: e.mosque_name,
    date: e.event_date,
    maghribTime: e.maghrib_time,
    mosquePlates: e.mosque_plates,
    pledged: e.pledged,
    ...totals,
    pledges: pledges.map(
      (p): Pledge => ({
        id: p.id,
        firstName: p.first_name,
        plates: p.plates,
        isSample: p.is_sample,
        createdAt: p.created_at,
      }),
    ),
  };
}

function isMissingTable(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "42P01";
}

/** Reads tonight. On a brand-new database, seeds the sample data first. */
export async function getTonight(): Promise<Tonight> {
  try {
    const tonight = await readTonight();
    if (tonight) return tonight;
  } catch (err) {
    if (!isMissingTable(err)) throw err;
  }
  await resetDemo();
  const seeded = await readTonight();
  if (!seeded) throw new Error("Could not load tonight's event after seeding.");
  return seeded;
}
