/** Real database tests: they call the API route handlers against the sufra_test database in Neon. */
import "./setup";
import assert from "node:assert/strict";
import { after, before, beforeEach, mock, test } from "node:test";
import { POST as clearRoute } from "../app/api/nights/[date]/clear/route";
import { POST as pledgeRoute } from "../app/api/nights/[date]/pledges/route";
import { GET as getRoute, PATCH as editRoute } from "../app/api/nights/[date]/route";
import { DELETE as cancelRoute, PUT as rsvpRoute } from "../app/api/nights/[date]/rsvp/route";
import { GET as sessionRoute, POST as unlockRoute } from "../app/api/organizer/session/route";
import { PATCH as seasonRoute } from "../app/api/season/route";
import { getSql } from "../lib/db";
import { copyFirstVersion, ensureSchema } from "../lib/schema";
import type { Night } from "../lib/types";

const TONIGHT = "2026-12-13";
const TOMORROW = "2026-12-14";
const LAST = "2027-01-05";

type Options = { body?: unknown; device?: string; cookie?: string; ip?: string };
const request = (method: string, o: Options = {}) =>
  new Request("http://localhost/api", {
    method,
    headers: {
      ...(o.device ? { "x-device-id": o.device } : {}),
      ...(o.cookie ? { cookie: o.cookie } : {}),
      ...(o.ip ? { "x-forwarded-for": o.ip } : {}),
    },
    body: o.body === undefined ? undefined : JSON.stringify(o.body),
  });
const at = (date: string) => ({ params: Promise.resolve({ date }) });

const view = async (date = TONIGHT, device?: string): Promise<Night> =>
  (await getRoute(request("GET", { device }), at(date))).json();
const rsvp = (device: string | undefined, partySize: unknown, date = TONIGHT) =>
  rsvpRoute(request("PUT", { device, body: { partySize } }), at(date));
const cancel = (device: string, date = TONIGHT) => cancelRoute(request("DELETE", { device }), at(date));
const pledge = (firstName: unknown, plates: unknown, date = TONIGHT, requestId: unknown = crypto.randomUUID()) =>
  pledgeRoute(request("POST", { body: { firstName, plates, requestId } }), at(date));
const unlock = (passcode: unknown, ip?: string) => unlockRoute(request("POST", { body: { passcode }, ip }));
const id = () => crypto.randomUUID();

let cookie = "";
const edit = (body: unknown, date = TONIGHT, as = cookie) => editRoute(request("PATCH", { body, cookie: as }), at(date));
const clear = (body: unknown, date = TONIGHT, as = cookie) => clearRoute(request("POST", { body, cookie: as }), at(date));
const setDays = (days: unknown, as = cookie) => seasonRoute(request("PATCH", { body: { days }, cookie: as }));

before(async () => {
  mock.timers.enable({ apis: ["Date"], now: new Date(`${TONIGHT}T20:00:00Z`) });
  const sql = getSql();
  await sql`DROP TABLE IF EXISTS season, nights, rsvps, night_pledges, night_clears, passcode_attempts, pledges, checkins, events`;
  await ensureSchema();
  const res = await unlock("test-only-passcode");
  assert.equal(res.status, 200);
  cookie = res.headers.get("set-cookie")!.split(";")[0];
});
beforeEach(async () => {
  const sql = getSql();
  await sql.transaction([
    sql`TRUNCATE nights, rsvps, night_pledges, night_clears, passcode_attempts`,
    sql`UPDATE season SET days = 30`,
  ]);
});
after(() => mock.timers.reset());

test("a new night starts with zero guests, zero pledges and no shortage", async () => {
  const n = await view("tonight");
  assert.deepEqual(
    [n.date, n.day, n.isTonight, n.confirmed, n.rsvps, n.estimate, n.pledged, n.short, n.covered, n.pledges],
    [TONIGHT, 7, true, 0, 0, null, 0, 0, false, []],
  );
  assert.equal(n.maghribIsCalculated, true);
});

test("an RSVP of 4 adds 4 people, and survives a fresh read", async () => {
  const me = id();
  assert.equal((await rsvp(me, 4)).status, 200);
  const n = await view(TONIGHT, me);
  assert.deepEqual([n.confirmed, n.rsvps, n.short, n.myPartySize], [4, 1, 4, 4]);
});

test("updating an RSVP replaces the number; cancelling removes it; it can be made again", async () => {
  const me = id();
  await rsvp(me, 5);
  await rsvp(me, 3);
  assert.deepEqual([(await view()).confirmed, (await view()).rsvps], [3, 1]);
  assert.equal((await cancel(me)).status, 200);
  const n = await view(TONIGHT, me);
  assert.deepEqual([n.confirmed, n.short, n.myPartySize], [0, 0, null]);
  await rsvp(me, 2);
  assert.equal((await view()).confirmed, 2);
});

test("10 taps at the same moment from one device count once", async () => {
  const me = id();
  await Promise.all(Array.from({ length: 10 }, () => rsvp(me, 4)));
  await rsvp(me.toUpperCase(), 4);
  assert.deepEqual([(await view()).confirmed, (await view()).rsvps], [4, 1]);
});

test("one guest can't change another's RSVP, and device IDs are never sent out", async () => {
  const [a, b] = [id(), id()];
  await rsvp(a, 4);
  await cancel(b);
  await rsvp(b, 2);
  assert.equal((await view(TONIGHT, a)).myPartySize, 4);
  const asStranger = await view();
  assert.deepEqual([asStranger.confirmed, asStranger.myPartySize], [6, null]);
  assert.ok(!JSON.stringify(asStranger).includes(a));
});

test("the estimate is never added to confirmed guests", async () => {
  await edit({ estimate: 100, mosquePlates: 50 });
  await rsvp(id(), 3);
  const n = await view();
  assert.deepEqual([n.confirmed, n.estimate, n.needed, n.short], [3, 100, 100, 50]);
  await edit({ estimate: null });
  assert.deepEqual([(await view()).estimate, (await view()).needed], [null, 3]);
});

test("pledges lower the shortage, and a later RSVP can reopen a covered night", async () => {
  await rsvp(id(), 10);
  await pledge("Omar", 10);
  assert.equal((await view()).covered, true);
  await rsvp(id(), 1);
  assert.deepEqual([(await view()).covered, (await view()).short], [false, 1]);
});

test("a repeated pledge request counts once; separate pledges both count", async () => {
  const requestId = id();
  await Promise.all(Array.from({ length: 5 }, () => pledge("Omar", 10, TONIGHT, requestId)));
  assert.equal((await view()).pledged, 10);
  await pledge("Omar", 10);
  assert.equal((await view()).pledged, 20);
});

test("each night keeps its own guests, pledges, plates and Maghrib time", async () => {
  const me = id();
  await rsvp(me, 4);
  await rsvp(me, 2, TOMORROW);
  await pledge("Omar", 5, TOMORROW);
  await edit({ mosquePlates: 7, maghribTime: "16:50" }, LAST);
  const [a, b, c] = [await view(TONIGHT, me), await view(TOMORROW, me), await view(LAST, me)];
  assert.deepEqual([a.confirmed, a.pledged, a.mosquePlates, a.myPartySize], [4, 0, 0, 4]);
  assert.deepEqual([b.confirmed, b.pledged, b.mosquePlates, b.myPartySize], [2, 5, 0, 2]);
  assert.deepEqual([c.confirmed, c.pledged, c.mosquePlates, c.maghribTime, c.day], [0, 0, 7, "4:50 PM", 30]);
  assert.equal(a.maghribIsCalculated, true);
});

test("past nights can be viewed but not changed", async () => {
  const yesterday = "2026-12-12";
  assert.equal((await view(yesterday)).isPast, true);
  const all = await Promise.all([
    rsvp(id(), 1, yesterday),
    cancel(id(), yesterday),
    pledge("X", 5, yesterday),
    edit({ mosquePlates: 5 }, yesterday),
    clear({ rsvps: 0, pledges: 0 }, yesterday),
  ]);
  assert.deepEqual(all.map((r) => r.status), [409, 409, 409, 409, 409]);
});

test("29 days hides night 30 without deleting it; 30 brings it back", async () => {
  await rsvp(id(), 6, LAST);
  assert.equal((await setDays(29)).status, 200);
  assert.equal((await getRoute(request("GET"), at(LAST))).status, 404);
  assert.equal((await rsvp(id(), 1, LAST)).status, 404);
  assert.equal((await setDays(30)).status, 200);
  assert.equal((await view(LAST)).confirmed, 6);
  assert.equal((await setDays(31)).status, 400);
});

test("organizer changes are refused without a valid passcode session", async () => {
  await rsvp(id(), 2);
  const start = await view();
  const later = String(Math.floor(Date.now() / 1000) + 9999);
  for (const bad of ["", "sufra_organizer=1", `sufra_organizer=${later}.${"0".repeat(64)}`, cookie.replace(/=\d+/, `=${later}`)]) {
    const all = [await edit({ mosquePlates: 9 }, TONIGHT, bad), await clear({ rsvps: 1, pledges: 0 }, TONIGHT, bad), await setDays(29, bad)];
    assert.deepEqual(all.map((r) => r.status), [401, 401, 401]);
  }
  assert.deepEqual(await view(), start);
});

test("a session stops working after 12 hours", async () => {
  const unlocked = async () => (await (await sessionRoute(request("GET", { cookie }))).json()).unlocked;
  assert.equal(await unlocked(), true);
  mock.timers.setTime(Date.now() + 12 * 3600_000 + 1000);
  assert.equal(await unlocked(), false);
  mock.timers.setTime(Date.parse(`${TONIGHT}T20:00:00Z`));
});

test("wrong passcodes are refused, and tries are limited to 10 even when sent together", async () => {
  const wrong = await Promise.all(Array.from({ length: 14 }, () => unlock("nope", "203.0.113.5")));
  assert.equal(wrong.filter((r) => r.status === 401).length, 10);
  assert.equal(wrong.filter((r) => r.status === 429).length, 4);
  assert.equal((await unlock("test-only-passcode", "203.0.113.5")).status, 429);
  assert.equal((await unlock("test-only-passcode", "203.0.113.6")).status, 200);
  const stored = JSON.stringify(await getSql()`SELECT * FROM passcode_attempts`);
  assert.ok(!stored.includes("203.0.113"));
});

test("with no passcode on the server, nobody can edit", async () => {
  const saved = process.env.ORGANIZER_PASSCODE;
  delete process.env.ORGANIZER_PASSCODE;
  assert.equal((await unlock("")).status, 400);
  assert.equal((await unlock("anything")).status, 503);
  assert.equal((await edit({ mosquePlates: 9 })).status, 401);
  process.env.ORGANIZER_PASSCODE = saved;
});

test("clearing a night empties only that night, and deletes nothing", async () => {
  const me = id();
  await rsvp(me, 4);
  await pledge("Omar", 5);
  await edit({ estimate: 80, mosquePlates: 20 });
  await rsvp(me, 2, TOMORROW);
  assert.equal((await clear({ rsvps: 1, pledges: 1 })).status, 200);
  const n = await view(TONIGHT, me);
  assert.deepEqual([n.confirmed, n.pledged, n.estimate, n.mosquePlates, n.myPartySize], [0, 0, null, 0, null]);
  assert.equal((await view(TOMORROW)).confirmed, 2);
  const [kept] = await getSql()`
    SELECT (SELECT count(*)::int FROM rsvps WHERE archived_at IS NOT NULL) AS rsvps,
           (SELECT count(*)::int FROM night_pledges WHERE archived_at IS NOT NULL) AS pledges,
           (SELECT previous->'night'->>'estimate' FROM night_clears) AS estimate`;
  assert.deepEqual(kept, { rsvps: 1, pledges: 1, estimate: "80" });
  assert.equal((await rsvp(me, 3)).status, 200);
  assert.equal((await view()).confirmed, 3);
});

test("clearing is refused if someone RSVPed or pledged after the confirmation was shown", async () => {
  await rsvp(id(), 4);
  await rsvp(id(), 1);
  assert.equal((await clear({ rsvps: 1, pledges: 0 })).status, 409);
  assert.equal((await view()).confirmed, 5);
});

test("bad input is rejected and changes nothing", async () => {
  const start = await view();
  const me = id();
  const bad = [
    rsvp(me, 0), rsvp(me, 16), rsvp(me, 2.5), rsvp(me, "3"), rsvp(me, undefined), rsvp(undefined, 2), rsvp("not-a-uuid", 2),
    pledge("", 10), pledge("X", 0), pledge("X", 101), pledge("X", "10"), pledge("X", 5, TONIGHT, "nope"),
    edit({}), edit({ estimate: 0 }), edit({ estimate: 12.5 }), edit({ mosquePlates: -1 }), edit({ mosquePlates: null }),
    edit({ mosquePlates: 2001 }), edit({ maghribTime: "25:00" }), edit({ mosquePlates: 9, maghribTime: "nope" }),
    clear({}), unlock(""), unlock(123),
  ];
  for (const res of await Promise.all(bad)) assert.equal(res.status, 400);
  for (const date of ["2026-12-06", "2027-01-06", "2026-13-40", "x"]) assert.equal((await rsvp(me, 2, date)).status, 404);
  assert.deepEqual(await view(), start);
});

test("migration copies real entries, skips samples, changes no old data, and can run twice", async () => {
  const sql = getSql();
  await sql.transaction([
    sql`CREATE TABLE events (id int PRIMARY KEY, event_date date, maghrib_time text, expected_guests int, mosque_plates int)`,
    sql`CREATE TABLE checkins (id bigserial PRIMARY KEY, device_id text, is_sample boolean, created_at timestamptz)`,
    sql`CREATE TABLE pledges (id bigserial PRIMARY KEY, first_name text, plates int, is_sample boolean, created_at timestamptz)`,
    sql`INSERT INTO events VALUES (1, '2026-12-12', '6:04 PM', 300, 70)`,
    sql`INSERT INTO checkins (device_id, is_sample, created_at) SELECT 'sample-' || n, true, now() FROM generate_series(1, 120) n`,
    sql`INSERT INTO checkins (device_id, is_sample, created_at) VALUES ('11111111-1111-4111-8111-111111111111', false, '2026-12-13T01:38:09Z')`,
    sql`INSERT INTO pledges (first_name, plates, is_sample, created_at)
        VALUES ('Aisha', 10, true, now()), ('Yusuf', 20, true, now()), ('Real A', 20, false, '2026-12-13T01:37:47Z'), ('Real B', 20, false, '2026-12-13T01:38:54Z')`,
  ]);
  assert.deepEqual(await copyFirstVersion(), { rsvps: 1, pledges: 2 });
  const n = await view("2026-12-12", "11111111-1111-4111-8111-111111111111");
  assert.deepEqual([n.confirmed, n.estimate, n.mosquePlates, n.pledged, n.short, n.myPartySize], [1, 300, 70, 40, 190, 1]);
  assert.equal(n.maghribIsCalculated, true);
  assert.deepEqual(n.pledges.map((p) => p.firstName), ["Real B", "Real A"]);
  assert.deepEqual(await copyFirstVersion(), { rsvps: 0, pledges: 0 });
  await ensureSchema();
  const [old] = await sql`SELECT (SELECT count(*)::int FROM checkins) AS checkins, (SELECT count(*)::int FROM pledges) AS pledges`;
  assert.deepEqual(old, { checkins: 121, pledges: 4 });
  assert.equal((await view()).confirmed, 0);
});
