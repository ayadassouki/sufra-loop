import { badRequest, intInRange, problem, readJson } from "@/lib/api";
import { changeNight, type NightContext } from "@/lib/nightRoute";
import { clearNight } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Organizer only: starts one night over. Body: { rsvps, pledges }, the counts shown when confirming.
 * Refused if they have changed since. Nothing is deleted (see clearNight).
 */
export async function POST(req: Request, ctx: NightContext) {
  return changeNight(req, ctx, { organizerOnly: true }, async (night) => {
    const body = await readJson(req);
    const rsvps = intInRange(body?.rsvps, 0, 1_000_000);
    const pledges = intInRange(body?.pledges, 0, 1_000_000);
    if (rsvps === null || pledges === null) return badRequest("Send the counts you're clearing.");
    if (!(await clearNight(night.date, { rsvps, pledges }))) {
      return problem(409, "Something changed on this night, so it wasn't cleared. Check it and try again.");
    }
  });
}
