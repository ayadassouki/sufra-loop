import { ok, serverError } from "@/lib/api";
import { resetTonight } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Restores the sample data. No login (by design), so anyone can call it. */
export async function POST() {
  try {
    return ok(await resetTonight());
  } catch (err) {
    return serverError(err);
  }
}
