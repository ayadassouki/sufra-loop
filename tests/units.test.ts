import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, dayOfSeason, isDate, makeSeason, torontoToday } from "../lib/dates";
import { calculatedMaghrib, toDisplayTime, toInputTime } from "../lib/time";
import { computeTotals } from "../lib/totals";

test("totals: confirmed guests drive the shortage when there is no estimate", () => {
  assert.deepEqual(computeTotals({ confirmed: 5, estimate: null, mosquePlates: 0, pledged: 0 }), {
    needed: 5, available: 0, short: 5, covered: false,
  });
});

test("totals: confirmed and estimate are never added; the higher one counts", () => {
  const base = { mosquePlates: 50, pledged: 0 };
  assert.equal(computeTotals({ ...base, confirmed: 3, estimate: 100 }).short, 50);
  assert.equal(computeTotals({ ...base, confirmed: 110, estimate: 100 }).short, 60);
});

test("totals: an empty night is not 'covered', and the shortage never goes below 0", () => {
  assert.equal(computeTotals({ confirmed: 0, estimate: null, mosquePlates: 50, pledged: 0 }).covered, false);
  const t = computeTotals({ confirmed: 10, estimate: null, mosquePlates: 50, pledged: 0 });
  assert.deepEqual([t.short, t.covered], [0, true]);
});

test("dates: 29 and 30 day months have the right last night", () => {
  const start = "2026-12-07";
  assert.equal(dayOfSeason({ startDate: start, days: 30 }, start), 1);
  assert.equal(dayOfSeason({ startDate: start, days: 30 }, "2027-01-05"), 30);
  assert.equal(dayOfSeason({ startDate: start, days: 29 }, "2027-01-05"), null);
  assert.equal(dayOfSeason({ startDate: start, days: 30 }, "2026-12-06"), null);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("dates: tonight is picked, or the closest night outside the month", () => {
  const pick = (today: string) => makeSeason("2026-12-07", 29, today).defaultDate;
  assert.deepEqual([pick("2026-12-13"), pick("2026-12-01"), pick("2027-02-01")], ["2026-12-13", "2026-12-07", "2027-01-04"]);
});

test("dates: today follows Toronto, not the server's time zone", () => {
  assert.equal(torontoToday(new Date("2026-12-14T04:59:00Z")), "2026-12-13");
  assert.equal(torontoToday(new Date("2026-12-14T05:01:00Z")), "2026-12-14");
});

test("dates: rejects things that aren't real dates", () => {
  for (const bad of ["2026-02-30", "2026-1-1", "tonight", "", null, "2026-12-13'"]) assert.equal(isDate(bad), false);
});

test("time: converts both ways and rejects bad input", () => {
  for (const [input, display] of [["18:04", "6:04 PM"], ["00:05", "12:05 AM"], ["12:30", "12:30 PM"]]) {
    assert.equal(toDisplayTime(input), display);
    assert.equal(toInputTime(display), input);
  }
  for (const bad of ["24:00", "6:04", "", "18:60", null, 1804]) assert.equal(toDisplayTime(bad), null);
});

test("time: calculated Maghrib is close to Toronto's real sunset, in winter and summer", () => {
  const minutes = (t: string) => Number(toInputTime(t).slice(0, 2)) * 60 + Number(toInputTime(t).slice(3));
  for (const [date, real] of [["2026-12-13", "4:41 PM"], ["2027-02-08", "5:35 PM"], ["2026-06-21", "9:03 PM"]]) {
    assert.ok(Math.abs(minutes(calculatedMaghrib(date)) - minutes(real)) <= 3, `${date}: ${calculatedMaghrib(date)}`);
  }
});
