import { getSql, TONIGHT_ID } from "./db";
import { computeTotals } from "./totals";
import type { Pledge, Tonight } from "./types";

type EventRow = {
  mosque_name: string;
  event_date: string;
  maghrib_time: string;
  expected_guests: number;
  mosque_plates: number;
  is_demo: boolean;
  run_id: string;
  checked_in: number;
  added_checkins: number;
  pledged: number;
  added_pledges: number;
};

type PledgeRow = {
  id: string;
  first_name: string;
  plates: number;
  is_sample: boolean;
  created_at: string;
};

/** Reads tonight from Neon, or null if there is no event yet. */
export async function readTonight(): Promise<Tonight | null> {
  const sql = getSql();
  // One read-only transaction, so the totals and the pledge list always agree.
  const [events, pledges] = (await sql.transaction(
    [
      sql`
        SELECT e.mosque_name,
               e.event_date::text AS event_date,
               e.maghrib_time,
               e.expected_guests,
               e.mosque_plates,
               e.is_demo,
               e.run_id::text AS run_id,
               c.checked_in,
               c.added_checkins,
               p.pledged,
               p.added_pledges
        FROM events e
        CROSS JOIN LATERAL (
          SELECT count(*)::int AS checked_in,
                 (count(*) FILTER (WHERE NOT is_sample))::int AS added_checkins
          FROM checkins WHERE event_id = e.id
        ) c
        CROSS JOIN LATERAL (
          SELECT coalesce(sum(plates), 0)::int AS pledged,
                 (count(*) FILTER (WHERE NOT is_sample))::int AS added_pledges
          FROM pledges WHERE event_id = e.id
        ) p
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

  return {
    mosqueName: e.mosque_name,
    date: e.event_date,
    maghribTime: e.maghrib_time,
    expectedGuests: e.expected_guests,
    checkedIn: e.checked_in,
    mosquePlates: e.mosque_plates,
    pledged: e.pledged,
    ...computeTotals({
      expectedGuests: e.expected_guests,
      checkedIn: e.checked_in,
      mosquePlates: e.mosque_plates,
      pledged: e.pledged,
    }),
    isDemo: e.is_demo,
    runId: e.run_id,
    addedSinceReset: { pledges: e.added_pledges, checkins: e.added_checkins },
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
