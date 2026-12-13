/** "18:04" → "6:04 PM"; null if it isn't a valid 24-hour time. */
export function toDisplayTime(value: unknown): string | null {
  const m = typeof value === "string" ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value) : null;
  if (!m) return null;
  const hour = Number(m[1]);
  return `${hour % 12 || 12}:${m[2]} ${hour < 12 ? "AM" : "PM"}`;
}

/** "6:04 PM" → "18:04" (what <input type="time"> needs); "" if unreadable. */
export function toInputTime(display: string): string {
  const m = /^(\d{1,2}):([0-5]\d) (AM|PM)$/.exec(display);
  if (!m) return "";
  const hour = (Number(m[1]) % 12) + (m[3] === "PM" ? 12 : 0);
  return `${String(hour).padStart(2, "0")}:${m[2]}`;
}
