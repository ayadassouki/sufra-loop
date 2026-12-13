import { badRequest, ok, problem, readJson, serverError } from "@/lib/api";
import { isOrganizer } from "@/lib/organizer";
import { getNight, setSeasonDays } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Organizer only: sets the month to 29 or 30 days. Body: { days }. Night 30 is hidden, never deleted. */
export async function PATCH(req: Request) {
  try {
    if (!isOrganizer(req)) return problem(401, "Enter the organizer passcode to make changes.");
    const days = (await readJson(req))?.days;
    if (days !== 29 && days !== 30) return badRequest("The month must have 29 or 30 days.");
    await setSeasonDays(days);
    return ok(await getNight("tonight"));
  } catch (err) {
    return serverError(err);
  }
}
