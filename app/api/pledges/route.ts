import { badRequest, cleanName, intInRange, ok, readJson, serverError } from "@/lib/api";
import { limits } from "@/lib/config";
import { addPledge } from "@/lib/store";

export const dynamic = "force-dynamic";

/** A sponsor pledges plates for tonight. Body: { firstName: string, plates: number } */
export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body) return badRequest("Send a JSON body.");

  const firstName = cleanName(body.firstName, limits.nameMax);
  if (!firstName) return badRequest(`Please add a first name (up to ${limits.nameMax} characters).`);

  const plates = intInRange(body.plates, limits.pledgeMin, limits.pledgeMax);
  if (plates === null) {
    return badRequest(`Plates must be a whole number from ${limits.pledgeMin} to ${limits.pledgeMax}.`);
  }

  try {
    return ok(await addPledge(firstName, plates), 201);
  } catch (err) {
    return serverError(err);
  }
}
