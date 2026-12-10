/**
 * What the API routes call. Uses Neon Postgres; falls back to an in-memory sample
 * store only for local preview (no DATABASE_URL and not production).
 */
import { getSql, TONIGHT_ID } from "./db";
import { memoryAddPledge, memoryReset, memoryTonight } from "./memoryStore";
import { resetDemo } from "./seed";
import { getTonight as dbTonight } from "./tonight";
import type { Tonight } from "./types";

function useMemory(): boolean {
  return !process.env.DATABASE_URL && process.env.NODE_ENV !== "production";
}

export async function getTonight(): Promise<Tonight> {
  return useMemory() ? memoryTonight() : dbTonight();
}

export async function addPledge(firstName: string, plates: number): Promise<Tonight> {
  if (useMemory()) {
    memoryAddPledge(firstName, plates);
    return memoryTonight();
  }
  await dbTonight(); // makes sure tonight exists (seeds a brand-new database)
  await getSql()`
    INSERT INTO pledges (event_id, first_name, plates)
    VALUES (${TONIGHT_ID}, ${firstName}, ${plates})`;
  return dbTonight();
}

export async function resetTonight(): Promise<Tonight> {
  if (useMemory()) {
    memoryReset();
    return memoryTonight();
  }
  await resetDemo();
  return dbTonight();
}
