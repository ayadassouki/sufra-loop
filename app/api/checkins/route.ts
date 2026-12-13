import { badRequest, isUuid, ok, readJson, serverError } from "@/lib/api";
import { checkIn } from "@/lib/store";

export const dynamic = "force-dynamic";

/** A guest checks in. Body: { deviceId: uuid }. Repeats from one device count once. */
export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body || !isUuid(body.deviceId)) return badRequest("Send a valid device ID.");
  try {
    const result = await checkIn(body.deviceId.toLowerCase());
    return ok(result, result.alreadyCheckedIn ? 200 : 201);
  } catch (err) {
    return serverError(err);
  }
}
