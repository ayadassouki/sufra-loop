import { badRequest, intInRange, ok, readJson, serverError } from "@/lib/api";
import { limits } from "@/lib/config";
import { getTonight, updateTonight } from "@/lib/store";
import { toDisplayTime } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Public, read-only: everything every screen needs, polled about every 3 seconds. */
export async function GET() {
  try {
    return ok(await getTonight());
  } catch (err) {
    return serverError(err);
  }
}

/** The organizer edits tonight. Body: any of { expectedGuests, mosquePlates, maghribTime "HH:MM" }. */
export async function PATCH(req: Request) {
  const body = await readJson(req);
  if (!body) return badRequest("Send a JSON body.");

  const changes: Parameters<typeof updateTonight>[0] = {};
  if (body.expectedGuests !== undefined) {
    const n = intInRange(body.expectedGuests, limits.expectedGuestsMin, limits.expectedGuestsMax);
    if (n === null) {
      return badRequest(
        `Expected guests must be a whole number from ${limits.expectedGuestsMin} to ${limits.expectedGuestsMax}.`,
      );
    }
    changes.expectedGuests = n;
  }
  if (body.mosquePlates !== undefined) {
    const n = intInRange(body.mosquePlates, 0, limits.mosquePlatesMax);
    if (n === null) return badRequest(`Plates must be a whole number from 0 to ${limits.mosquePlatesMax}.`);
    changes.mosquePlates = n;
  }
  if (body.maghribTime !== undefined) {
    const time = toDisplayTime(body.maghribTime);
    if (!time) return badRequest("Enter a valid Maghrib time.");
    changes.maghribTime = time;
  }
  if (Object.keys(changes).length === 0) return badRequest("Nothing to change.");

  try {
    return ok(await updateTonight(changes));
  } catch (err) {
    return serverError(err);
  }
}
