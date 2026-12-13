import { NextResponse } from "next/server";

const noStore = { "Cache-Control": "no-store" };

export function ok(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: noStore });
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400, headers: noStore });
}

export function problem(status: 401 | 404 | 409 | 429 | 503, message: string) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

/** Logs the real error on the server and returns a plain message to the screen. */
export function serverError(err: unknown) {
  console.error(err);
  return NextResponse.json(
    { error: "Something went wrong. Please try again." },
    { status: 500, headers: noStore },
  );
}

/** Trims, collapses spaces and drops control characters. */
export function cleanName(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const name = value
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (name.length < 1 || name.length > max) return null;
  return name;
}

export function intInRange(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  if (value < min || value > max) return null;
  return value;
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}
