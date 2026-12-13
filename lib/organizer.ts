/**
 * Organizer passcode. The passcode lives only in the server's ORGANIZER_PASSCODE setting.
 * A correct one earns a signed, HttpOnly cookie that expires after 12 hours; changing the
 * passcode makes every existing cookie invalid.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { getSql } from "./db";

const COOKIE = "sufra_organizer";
const SESSION_SECONDS = 12 * 60 * 60;
const MIN_LENGTH = 6;
const MAX_ATTEMPTS = 10;
const WINDOW_MINUTES = 15;

function passcode(): string | null {
  const value = process.env.ORGANIZER_PASSCODE?.trim();
  return value && value.length >= MIN_LENGTH ? value : null;
}

const sign = (code: string, text: string) =>
  createHmac("sha256", `sufra-organizer:${code}`).update(text).digest("hex");

/** Compares without leaking, through timing, how much matched. */
function same(a: string, b: string): boolean {
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function isOrganizer(req: Request): boolean {
  const code = passcode();
  if (!code) return false;
  const match = new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d+)\\.([0-9a-f]{64})(?:;|$)`).exec(req.headers.get("cookie") ?? "");
  if (!match) return false;
  const [, expires, signature] = match;
  return Number(expires) > Date.now() / 1000 && same(signature, sign(code, expires));
}

function cookie(value: string, maxAge: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

export const lockCookie = () => cookie("", 0);

export type UnlockResult =
  | { result: "ok"; cookie: string }
  | { result: "wrong" | "too-many" | "not-set-up" };

/** Checks a passcode, allowing 10 tries per visitor in 15 minutes. */
export async function unlock(req: Request, given: string): Promise<UnlockResult> {
  const code = passcode();
  if (!code) return { result: "not-set-up" };

  // Vercel sets x-forwarded-for itself. Only a keyed hash of the address is stored.
  const address = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const client = sign(code, `client:${address}`);
  const sql = getSql();
  // Recorded before checking, so many tries at once can't slip past the limit.
  const results = (await sql.transaction([
    sql`DELETE FROM passcode_attempts WHERE attempted_at < now() - make_interval(mins => ${WINDOW_MINUTES}::int)`,
    sql`SELECT pg_advisory_xact_lock(hashtext(${client}))`,
    sql`INSERT INTO passcode_attempts (client_hash) VALUES (${client})`,
    sql`SELECT count(*)::int AS tries FROM passcode_attempts WHERE client_hash = ${client}`,
  ])) as { tries: number }[][];
  if (results[3][0].tries > MAX_ATTEMPTS) return { result: "too-many" };
  if (!same(given.trim(), code)) return { result: "wrong" };

  await sql`DELETE FROM passcode_attempts WHERE client_hash = ${client}`;
  const expires = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  return { result: "ok", cookie: cookie(`${expires}.${sign(code, expires)}`, SESSION_SECONDS) };
}
