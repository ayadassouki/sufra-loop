import { badRequest, conflict, isUuid, ok, readJson, serverError } from "@/lib/api";
import { resetTonight } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * Restores the sample data. Body: { runId } from GET /api/tonight.
 * Refused for a real event, and for a page that is out of date.
 */
export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body || !isUuid(body.runId)) return badRequest("Send the current run ID.");
  try {
    const tonight = await resetTonight(body.runId);
    if (!tonight) {
      return conflict("Nothing was reset: this isn't a demo night, or someone already reset it.");
    }
    return ok(tonight);
  } catch (err) {
    return serverError(err);
  }
}
