import { ok, serverError } from "@/lib/api";
import { getTonight } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Public, read-only: everything every screen needs, polled about every 3 seconds. */
export async function GET() {
  try {
    return ok(await getTonight());
  } catch (err) {
    return serverError(err);
  }
}
