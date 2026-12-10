/**
 * Local preview only: an in-memory copy of tonight, used when DATABASE_URL isn't set
 * and the app isn't running in production. Lost on restart; never used on Vercel.
 */
import { SAMPLE } from "./seed";
import { computeTotals } from "./totals";
import type { Pledge, Tonight } from "./types";

type State = { mosquePlates: number; checkins: number; pledges: Pledge[]; nextId: number };

const g = globalThis as unknown as { __sufraMemory?: State };

function fresh(): State {
  const now = Date.now();
  return {
    mosquePlates: SAMPLE.mosquePlates,
    checkins: 0,
    nextId: 3,
    pledges: SAMPLE.pledges
      .map((p, i) => ({
        id: String(i + 1),
        firstName: p.firstName,
        plates: p.plates,
        isSample: true,
        createdAt: new Date(now - p.minutesAgo * 60_000).toISOString(),
      }))
      .reverse(),
  };
}

function state(): State {
  return (g.__sufraMemory ??= fresh());
}

export function memoryTonight(): Tonight {
  const s = state();
  const pledged = s.pledges.reduce((sum, p) => sum + p.plates, 0);
  return {
    mosqueName: SAMPLE.mosqueName,
    date: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date()),
    maghribTime: SAMPLE.maghribTime,
    mosquePlates: s.mosquePlates,
    pledged,
    ...computeTotals({
      baseGuests: SAMPLE.baseGuests,
      checkins: s.checkins,
      mosquePlates: s.mosquePlates,
      pledged,
    }),
    pledges: s.pledges.slice(0, 50),
  };
}

export function memoryAddPledge(firstName: string, plates: number): void {
  const s = state();
  s.pledges.unshift({
    id: String(s.nextId++),
    firstName,
    plates,
    isSample: false,
    createdAt: new Date().toISOString(),
  });
}

export function memoryReset(): void {
  g.__sufraMemory = fresh();
}
