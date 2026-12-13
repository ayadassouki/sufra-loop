/** Shared by the /api/nights/[date] routes. */
import { NextResponse } from "next/server";
import { isUuid, ok, problem, serverError } from "./api";
import { isDate } from "./dates";
import { isOrganizer } from "./organizer";
import { getNight } from "./store";
import type { Night } from "./types";

export type NightContext = { params: Promise<{ date: string }> };

/** The device ID travels in a header, never in the address. */
export function deviceFrom(req: Request): string | null {
  const id = req.headers.get("x-device-id");
  return isUuid(id) ? id.toLowerCase() : null;
}

/**
 * Runs a change to one night, then answers with that night's fresh numbers.
 * Refuses dates outside the month, past nights, and (if asked) anyone without the passcode.
 */
export async function changeNight(
  req: Request,
  ctx: NightContext,
  options: { organizerOnly?: boolean; status?: number },
  change: (night: Night) => Promise<NextResponse | void>,
): Promise<NextResponse> {
  try {
    if (options.organizerOnly && !isOrganizer(req)) {
      return problem(401, "Enter the organizer passcode to make changes.");
    }
    const { date } = await ctx.params;
    const night = isDate(date) ? await getNight(date) : null;
    if (!night) return problem(404, "That date isn't a night of this Ramadan.");
    if (night.isPast) return problem(409, "This night has passed, so it can't be changed.");
    const refused = await change(night);
    if (refused) return refused;
    return ok(await getNight(date, deviceFrom(req)), options.status ?? 200);
  } catch (err) {
    return serverError(err);
  }
}
