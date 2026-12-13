import { badRequest, intInRange, readJson } from "@/lib/api";
import { limits } from "@/lib/config";
import { changeNight, deviceFrom, type NightContext } from "@/lib/nightRoute";
import { cancelRsvp, saveRsvp } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Creates or updates this device's RSVP. Header: x-device-id. Body: { partySize }, including the guest. */
export async function PUT(req: Request, ctx: NightContext) {
  return changeNight(req, ctx, {}, async (night) => {
    const deviceId = deviceFrom(req);
    if (!deviceId) return badRequest("Send a valid device ID.");
    const partySize = intInRange((await readJson(req))?.partySize, limits.partyMin, limits.partyMax);
    if (partySize === null) {
      return badRequest(`The number of people must be from ${limits.partyMin} to ${limits.partyMax}.`);
    }
    await saveRsvp(night.date, deviceId, partySize);
  });
}

/** Cancels this device's RSVP. Header: x-device-id. */
export async function DELETE(req: Request, ctx: NightContext) {
  return changeNight(req, ctx, {}, async (night) => {
    const deviceId = deviceFrom(req);
    if (!deviceId) return badRequest("Send a valid device ID.");
    await cancelRsvp(night.date, deviceId);
  });
}
