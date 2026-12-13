import { badRequest, ok, problem, readJson, serverError } from "@/lib/api";
import { isOrganizer, lockCookie, unlock } from "@/lib/organizer";

export const dynamic = "force-dynamic";

/** Is editing unlocked in this browser? */
export async function GET(req: Request) {
  return ok({ unlocked: isOrganizer(req) });
}

/** Unlocks editing. Body: { passcode }. */
export async function POST(req: Request) {
  try {
    const given = (await readJson(req))?.passcode;
    if (typeof given !== "string" || !given.trim() || given.length > 200) return badRequest("Enter the passcode.");
    const outcome = await unlock(req, given);
    switch (outcome.result) {
      case "not-set-up":
        return problem(503, "Editing isn't set up yet: the server has no organizer passcode.");
      case "too-many":
        return problem(429, "Too many tries. Wait 15 minutes, then try again.");
      case "wrong":
        return problem(401, "That passcode isn't right.");
      case "ok": {
        const res = ok({ unlocked: true });
        res.headers.set("Set-Cookie", outcome.cookie);
        return res;
      }
    }
  } catch (err) {
    return serverError(err);
  }
}

/** Locks editing again. */
export async function DELETE() {
  const res = ok({ unlocked: false });
  res.headers.set("Set-Cookie", lockCookie());
  return res;
}
