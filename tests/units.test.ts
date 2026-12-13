import assert from "node:assert/strict";
import { test } from "node:test";
import { toDisplayTime, toInputTime } from "../lib/time";
import { computeTotals } from "../lib/totals";

const base = { expectedGuests: 120, checkedIn: 0, mosquePlates: 50, pledged: 30 };

test("totals: check-ins below the estimate are not added to it", () => {
  assert.equal(computeTotals({ ...base, checkedIn: 60 }).coming, 120);
  assert.equal(computeTotals({ ...base, checkedIn: 60 }).short, 40);
});

test("totals: check-ins above the estimate raise the shortage", () => {
  assert.deepEqual(computeTotals({ ...base, checkedIn: 125 }), {
    coming: 125,
    available: 80,
    short: 45,
    covered: false,
  });
});

test("totals: the shortage never goes below 0", () => {
  const t = computeTotals({ ...base, pledged: 500 });
  assert.equal(t.short, 0);
  assert.equal(t.covered, true);
});

test("time: converts both ways and rejects bad input", () => {
  for (const [input, display] of [
    ["18:04", "6:04 PM"],
    ["00:05", "12:05 AM"],
    ["12:30", "12:30 PM"],
  ]) {
    assert.equal(toDisplayTime(input), display);
    assert.equal(toInputTime(display), input);
  }
  for (const bad of ["24:00", "6:04", "", "18:60", null, 1804]) assert.equal(toDisplayTime(bad), null);
});
