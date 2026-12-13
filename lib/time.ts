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

const TORONTO = { latitude: 43.6532, longitude: -79.3832 };

/**
 * Toronto's sunset for a date (YYYY-MM-DD), as "4:41 PM". Standard sunrise equation,
 * good to a minute or two. Shown as "estimated" until the organizer sets the real time.
 */
export function calculatedMaghrib(date: string): string {
  const rad = Math.PI / 180;
  const n = Math.round((Date.parse(`${date}T12:00:00Z`) - Date.UTC(2000, 0, 1, 12)) / 86_400_000);
  const solarNoon = n - TORONTO.longitude / 360;
  const anomaly = (357.5291 + 0.98560028 * solarNoon) % 360;
  const center =
    1.9148 * Math.sin(anomaly * rad) + 0.02 * Math.sin(2 * anomaly * rad) + 0.0003 * Math.sin(3 * anomaly * rad);
  const ecliptic = (anomaly + center + 180 + 102.9372) % 360;
  const transit = solarNoon + 0.0053 * Math.sin(anomaly * rad) - 0.0069 * Math.sin(2 * ecliptic * rad);
  const sinDeclination = Math.sin(ecliptic * rad) * Math.sin(23.4397 * rad);
  const cosDeclination = Math.cos(Math.asin(sinDeclination));
  const hourAngle =
    Math.acos(
      (Math.sin(-0.833 * rad) - Math.sin(TORONTO.latitude * rad) * sinDeclination) /
        (Math.cos(TORONTO.latitude * rad) * cosDeclination),
    ) / rad;
  const sunset = new Date(Date.UTC(2000, 0, 1, 12) + (transit + hourAngle / 360) * 86_400_000);
  const hhmm = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Toronto",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(sunset);
  return toDisplayTime(hhmm) ?? "";
}
