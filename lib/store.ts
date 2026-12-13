/** What the API routes call. Everything is stored in Neon Postgres. */
import { dayOfSeason, makeSeason, torontoToday } from "./dates";
import { getSql } from "./db";
import { calculatedMaghrib } from "./time";
import { computeTotals } from "./totals";
import type { Night, Season } from "./types";

type SeasonRow = { mosque_name: string; start_date: string; days: 29 | 30 };
type NightRow = {
  maghrib_time: string | null;
  estimate: number | null;
  mosque_plates: number | null;
  confirmed: number;
  rsvps: number;
  pledged: number;
  pledge_count: number;
  my_party_size: number | null;
};
type PledgeRow = { id: string; first_name: string; plates: number; created_at: string };

async function readSeason(): Promise<{ mosqueName: string; season: Season }> {
  const [row] = (await getSql()`
    SELECT mosque_name, start_date::text, days FROM season WHERE id = 1`) as SeasonRow[];
  if (!row) throw new Error("The database isn't set up. Run: npm run db:migrate");
  return { mosqueName: row.mosque_name, season: makeSeason(row.start_date, row.days, torontoToday()) };
}

/** null when the date isn't a night of this month. "tonight" picks the default night. */
export async function getNight(date: string | "tonight", deviceId: string | null = null): Promise<Night | null> {
  const { mosqueName, season } = await readSeason();
  const nightDate = date === "tonight" ? season.defaultDate : date;
  const day = dayOfSeason(season, nightDate);
  if (day === null) return null;

  const sql = getSql();
  // One read-only transaction, so the totals and the pledge list always agree.
  const [[n], pledges] = (await sql.transaction(
    [
      sql`
        SELECT n.maghrib_time, n.estimate, n.mosque_plates, r.*, p.*
        FROM (SELECT ${nightDate}::date AS night_date) d
        LEFT JOIN nights n USING (night_date)
        CROSS JOIN LATERAL (
          SELECT coalesce(sum(party_size), 0)::int AS confirmed,
                 count(*)::int AS rsvps,
                 max(party_size) FILTER (WHERE device_id = ${deviceId}::text) AS my_party_size
          FROM rsvps WHERE night_date = d.night_date AND cancelled_at IS NULL AND archived_at IS NULL
        ) r
        CROSS JOIN LATERAL (
          SELECT coalesce(sum(plates), 0)::int AS pledged, count(*)::int AS pledge_count
          FROM night_pledges WHERE night_date = d.night_date AND archived_at IS NULL
        ) p`,
      sql`
        SELECT id::text, first_name, plates, created_at::text
        FROM night_pledges
        WHERE night_date = ${nightDate} AND archived_at IS NULL
        ORDER BY created_at DESC, id DESC
        LIMIT 50`,
    ],
    { readOnly: true, isolationLevel: "RepeatableRead" },
  )) as unknown as [NightRow[], PledgeRow[]];

  const mosquePlates = n.mosque_plates ?? 0;
  return {
    season,
    date: nightDate,
    day,
    isPast: nightDate < season.today,
    isTonight: nightDate === season.today,
    mosqueName,
    maghribTime: n.maghrib_time ?? calculatedMaghrib(nightDate),
    maghribIsCalculated: n.maghrib_time === null,
    confirmed: n.confirmed,
    rsvps: n.rsvps,
    estimate: n.estimate,
    mosquePlates,
    pledged: n.pledged,
    ...computeTotals({ confirmed: n.confirmed, estimate: n.estimate, mosquePlates, pledged: n.pledged }),
    pledges: pledges.map((p) => ({
      id: p.id,
      firstName: p.first_name,
      plates: p.plates,
      createdAt: p.created_at,
    })),
    pledgeCount: n.pledge_count,
    myPartySize: n.my_party_size,
  };
}

/** Creates or updates this device's one RSVP for the night. Sending it twice changes nothing. */
export async function saveRsvp(date: string, deviceId: string, partySize: number): Promise<void> {
  await getSql()`
    INSERT INTO rsvps (night_date, device_id, party_size)
    VALUES (${date}, ${deviceId}, ${partySize})
    ON CONFLICT (night_date, device_id) WHERE archived_at IS NULL
    DO UPDATE SET party_size = excluded.party_size, cancelled_at = NULL, updated_at = now()`;
}

export async function cancelRsvp(date: string, deviceId: string): Promise<void> {
  await getSql()`
    UPDATE rsvps SET cancelled_at = now(), updated_at = now()
    WHERE night_date = ${date} AND device_id = ${deviceId}
      AND cancelled_at IS NULL AND archived_at IS NULL`;
}

/** requestId makes a repeated send (double tap, retry) count once. */
export async function addPledge(
  date: string,
  pledge: { firstName: string; plates: number; requestId: string },
): Promise<void> {
  await getSql()`
    INSERT INTO night_pledges (night_date, first_name, plates, request_id)
    VALUES (${date}, ${pledge.firstName}, ${pledge.plates}, ${pledge.requestId})
    ON CONFLICT (request_id) DO NOTHING`;
}

/** Changes only the fields given; null clears. maghribTime is in display form ("4:41 PM"). */
export async function updateNight(
  date: string,
  changes: { estimate?: number | null; mosquePlates?: number; maghribTime?: string | null },
): Promise<void> {
  const { estimate, mosquePlates, maghribTime } = changes;
  await getSql()`
    INSERT INTO nights AS n (night_date, estimate, mosque_plates, maghrib_time)
    VALUES (${date}, ${estimate ?? null}::int, ${mosquePlates ?? 0}::int, ${maghribTime ?? null}::text)
    ON CONFLICT (night_date) DO UPDATE SET
      estimate      = CASE WHEN ${estimate !== undefined}::boolean THEN excluded.estimate ELSE n.estimate END,
      mosque_plates = CASE WHEN ${mosquePlates !== undefined}::boolean THEN excluded.mosque_plates ELSE n.mosque_plates END,
      maghrib_time  = CASE WHEN ${maghribTime !== undefined}::boolean THEN excluded.maghrib_time ELSE n.maghrib_time END`;
}

/**
 * Starts a night over. Nothing is deleted: RSVPs and pledges are archived, and the old
 * numbers are kept in night_clears. Returns false, changing nothing, if the night has
 * changed since the organizer was shown these counts.
 */
export async function clearNight(date: string, seen: { rsvps: number; pledges: number }): Promise<boolean> {
  const rows = await getSql()`
    WITH active_rsvps AS (
      SELECT id, cancelled_at FROM rsvps WHERE night_date = ${date} AND archived_at IS NULL
    ), active_pledges AS (
      SELECT id FROM night_pledges WHERE night_date = ${date} AND archived_at IS NULL
    ), allowed AS (
      SELECT 1 AS yes
      WHERE (SELECT count(*) FROM active_rsvps WHERE cancelled_at IS NULL) = ${seen.rsvps}::int
        AND (SELECT count(*) FROM active_pledges) = ${seen.pledges}::int
    ), log AS (
      INSERT INTO night_clears (night_date, previous)
      SELECT ${date}::date, jsonb_build_object(
        'night',   (SELECT to_jsonb(n) FROM nights n WHERE night_date = ${date}),
        'rsvps',   (SELECT coalesce(jsonb_agg(id), '[]') FROM active_rsvps),
        'pledges', (SELECT coalesce(jsonb_agg(id), '[]') FROM active_pledges))
      FROM allowed
      RETURNING id
    ), archived_rsvps AS (
      UPDATE rsvps SET archived_at = now()
      WHERE id IN (SELECT id FROM active_rsvps) AND EXISTS (SELECT 1 FROM allowed)
    ), archived_pledges AS (
      UPDATE night_pledges SET archived_at = now()
      WHERE id IN (SELECT id FROM active_pledges) AND EXISTS (SELECT 1 FROM allowed)
    ), numbers AS (
      UPDATE nights SET estimate = NULL, mosque_plates = 0
      WHERE night_date = ${date} AND EXISTS (SELECT 1 FROM allowed)
    )
    SELECT id FROM log`;
  return rows.length === 1;
}

/** Going to 29 only hides night 30; its data stays and comes back with 30. */
export async function setSeasonDays(days: 29 | 30): Promise<void> {
  await getSql()`UPDATE season SET days = ${days} WHERE id = 1`;
}
