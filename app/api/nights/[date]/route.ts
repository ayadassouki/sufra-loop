import { badRequest, intInRange, ok, problem, readJson, serverError } from "@/lib/api";
import { limits } from "@/lib/config";
import { isDate } from "@/lib/dates";
import { changeNight, deviceFrom, type NightContext } from "@/lib/nightRoute";
import { getNight, updateNight } from "@/lib/store";
import { toDisplayTime } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Public: one night's numbers. The date is YYYY-MM-DD or "tonight". Polled about every 3 seconds. */
export async function GET(req: Request, ctx: NightContext) {
  try {
    const { date } = await ctx.params;
    const night = date === "tonight" || isDate(date) ? await getNight(date, deviceFrom(req)) : null;
    return night ? ok(night) : problem(404, "That date isn't a night of this Ramadan.");
  } catch (err) {
    return serverError(err);
  }
}

/** Organizer only. Body: any of { estimate, mosquePlates, maghribTime "HH:MM" }; null clears estimate or time. */
export async function PATCH(req: Request, ctx: NightContext) {
  return changeNight(req, ctx, { organizerOnly: true }, async (night) => {
    const body = await readJson(req);
    if (!body) return badRequest("Send a JSON body.");

    const changes: Parameters<typeof updateNight>[1] = {};
    if (body.estimate !== undefined) {
      const n = body.estimate === null ? null : intInRange(body.estimate, limits.estimateMin, limits.estimateMax);
      if (n === null && body.estimate !== null) {
        return badRequest(`The estimate must be a whole number from ${limits.estimateMin} to ${limits.estimateMax}, or blank.`);
      }
      changes.estimate = n;
    }
    if (body.mosquePlates !== undefined) {
      const n = intInRange(body.mosquePlates, 0, limits.mosquePlatesMax);
      if (n === null) return badRequest(`Plates must be a whole number from 0 to ${limits.mosquePlatesMax}.`);
      changes.mosquePlates = n;
    }
    if (body.maghribTime !== undefined) {
      const time = toDisplayTime(body.maghribTime);
      if (time === null && body.maghribTime !== null) return badRequest("Enter a valid Maghrib time.");
      changes.maghribTime = time;
    }
    if (Object.keys(changes).length === 0) return badRequest("Nothing to change.");
    await updateNight(night.date, changes);
  });
}
