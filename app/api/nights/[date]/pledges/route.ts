import { badRequest, cleanName, intInRange, isUuid, readJson } from "@/lib/api";
import { limits } from "@/lib/config";
import { changeNight, type NightContext } from "@/lib/nightRoute";
import { addPledge } from "@/lib/store";

export const dynamic = "force-dynamic";

/** A sponsor pledges plates. Body: { firstName, plates, requestId: uuid }. A repeated requestId counts once. */
export async function POST(req: Request, ctx: NightContext) {
  return changeNight(req, ctx, { status: 201 }, async (night) => {
    const body = await readJson(req);
    if (!body) return badRequest("Send a JSON body.");
    const firstName = cleanName(body.firstName, limits.nameMax);
    if (!firstName) return badRequest(`Please add a first name (up to ${limits.nameMax} characters).`);
    const plates = intInRange(body.plates, limits.pledgeMin, limits.pledgeMax);
    if (plates === null) {
      return badRequest(`Plates must be a whole number from ${limits.pledgeMin} to ${limits.pledgeMax}.`);
    }
    if (!isUuid(body.requestId)) return badRequest("Send a valid request ID.");
    await addPledge(night.date, { firstName, plates, requestId: body.requestId });
  });
}
