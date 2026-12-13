/**
 * Real database tests: they call the API route handlers against the Neon branch in
 * TEST_DATABASE_URL (.env.test.local). They refuse to run against the app's own database.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { POST as checkInRoute } from "../app/api/checkins/route";
import { POST as resetRoute } from "../app/api/demo/reset/route";
import { POST as pledgeRoute } from "../app/api/pledges/route";
import { GET as getRoute, PATCH as editRoute } from "../app/api/tonight/route";
import { getSql } from "../lib/db";
import { setUpDatabase } from "../lib/store";
import type { Tonight } from "../lib/types";

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl) throw new Error("TEST_DATABASE_URL is not set. Add it to .env.test.local.");
const endpoint = (url: string) => new URL(url).hostname.replace("-pooler", "");
if (existsSync(".env.local")) {
  const appUrl = /^DATABASE_URL=(.+)$/m.exec(readFileSync(".env.local", "utf8"))?.[1]?.trim();
  if (appUrl && endpoint(appUrl) === endpoint(testUrl)) {
    throw new Error("TEST_DATABASE_URL is the app's own database. Use a separate Neon branch.");
  }
}
process.env.DATABASE_URL = testUrl;

const send = (body: unknown) =>
  new Request("http://localhost/api", { method: "POST", body: JSON.stringify(body) });
const read = async (): Promise<Tonight> => (await getRoute()).json();
const checkIn = (deviceId: unknown) => checkInRoute(send({ deviceId }));
const pledge = (firstName: unknown, plates: unknown) => pledgeRoute(send({ firstName, plates }));
const edit = (body: unknown) => editRoute(send(body));
const reset = (runId: unknown) => resetRoute(send({ runId }));

before(setUpDatabase);
beforeEach(async () => {
  await getSql()`UPDATE events SET is_demo = true`;
  assert.equal((await reset((await read()).runId)).status, 200);
});
after(async () => {
  await getSql()`UPDATE events SET is_demo = true`;
  await reset((await read()).runId);
});

test("sample night starts short 40", async () => {
  const t = await read();
  assert.deepEqual(
    [t.expectedGuests, t.checkedIn, t.coming, t.mosquePlates, t.pledged, t.short],
    [120, 120, 120, 50, 30, 40],
  );
});

test("a check-in is saved and raises people coming and the shortage", async () => {
  const id = crypto.randomUUID();
  const res = await checkIn(id);
  assert.equal(res.status, 201);
  const t = await read();
  assert.deepEqual([t.checkedIn, t.coming, t.short], [121, 121, 41]);
  const rows = await getSql()`SELECT is_sample FROM checkins WHERE device_id = ${id}`;
  assert.deepEqual(rows, [{ is_sample: false }]);
});

test("the same device counts once, even with 10 taps at the same moment", async () => {
  const id = crypto.randomUUID();
  const all = await Promise.all(Array.from({ length: 10 }, () => checkIn(id)));
  assert.equal(all.filter((r) => r.status === 201).length, 1);
  assert.equal(all.filter((r) => r.status === 200).length, 9);
  assert.equal((await checkIn(id.toUpperCase())).status, 200);
  assert.equal((await read()).checkedIn, 121);
});

test("different devices checking in together are all counted", async () => {
  await Promise.all(Array.from({ length: 8 }, () => checkIn(crypto.randomUUID())));
  assert.equal((await read()).checkedIn, 128);
});

test("check-ins are not added on top of expected guests", async () => {
  await edit({ expectedGuests: 150 });
  await checkIn(crypto.randomUUID());
  const t = await read();
  assert.deepEqual([t.expectedGuests, t.checkedIn, t.coming, t.short], [150, 121, 150, 70]);
});

test("pledges lower the shortage, and a late check-in can reopen a covered night", async () => {
  await pledge("Omar", 40);
  assert.equal((await read()).covered, true);
  await checkIn(crypto.randomUUID());
  const t = await read();
  assert.deepEqual([t.covered, t.short], [false, 1]);
});

test("organizer edits are saved, and change only the fields sent", async () => {
  assert.equal((await edit({ mosquePlates: 0 })).status, 200);
  assert.equal((await edit({ maghribTime: "16:42" })).status, 200);
  const t = await read();
  assert.deepEqual([t.expectedGuests, t.mosquePlates, t.maghribTime, t.short], [120, 0, "4:42 PM", 90]);
});

test("bad input is rejected and changes nothing", async () => {
  const start = await read();
  const bad = [
    checkIn("not-a-uuid"),
    checkIn("sample-1"),
    checkIn(undefined),
    pledge("", 10),
    pledge("X", 0),
    pledge("X", 101),
    pledge("X", "10"),
    edit({}),
    edit({ expectedGuests: 0 }),
    edit({ expectedGuests: 12.5 }),
    edit({ expectedGuests: null }),
    edit({ mosquePlates: -1 }),
    edit({ mosquePlates: 2001 }),
    edit({ maghribTime: "25:00" }),
    edit({ expectedGuests: 99, maghribTime: "nope" }),
    reset(undefined),
  ];
  for (const res of await Promise.all(bad)) assert.equal(res.status, 400);
  assert.deepEqual(await read(), start);
});

test("reset restores the sample night and starts a new run", async () => {
  const id = crypto.randomUUID();
  await checkIn(id);
  await pledge("Omar", 5);
  await edit({ expectedGuests: 200 });
  const dirty = await read();
  assert.deepEqual(dirty.addedSinceReset, { pledges: 1, checkins: 1 });
  assert.equal((await reset(dirty.runId)).status, 200);
  const t = await read();
  assert.deepEqual([t.short, t.checkedIn, t.pledges.length], [40, 120, 2]);
  assert.notEqual(t.runId, dirty.runId);
  assert.equal((await checkIn(id)).status, 201);
});

test("reset from an out-of-date page is refused and keeps new pledges", async () => {
  const stale = (await read()).runId;
  await reset(stale);
  await pledge("Omar", 5);
  assert.equal((await reset(stale)).status, 409);
  assert.equal((await read()).pledged, 35);
});

test("two resets at once: only one runs, and the sample data isn't doubled", async () => {
  const { runId } = await read();
  const both = await Promise.all([reset(runId), reset(runId)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  const t = await read();
  assert.deepEqual([t.checkedIn, t.pledged], [120, 30]);
});

test("a real (non-demo) event can't be reset, and setup never changes it", async () => {
  await checkIn(crypto.randomUUID());
  await pledge("Real donor", 7);
  await getSql()`UPDATE events SET is_demo = false`;
  const real = await read();
  assert.equal((await reset(real.runId)).status, 409);
  await setUpDatabase();
  assert.deepEqual(await read(), real);
});
