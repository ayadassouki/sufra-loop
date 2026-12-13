/** Date helpers for nights. Dates are plain YYYY-MM-DD strings, so they sort and compare as text. */
import type { Season } from "./types";

const DAY_MS = 86_400_000;

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Today's date in Toronto, whatever the server's or phone's time zone. */
export function torontoToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(now);
}

/** 1 for the first day of the month; null when the date isn't in it. */
export function dayOfSeason(season: { startDate: string; days: number }, date: string): number | null {
  const n = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${season.startDate}T00:00:00Z`)) / DAY_MS) + 1;
  return n >= 1 && n <= season.days ? n : null;
}

export function makeSeason(startDate: string, days: 29 | 30, today: string): Season {
  const last = addDays(startDate, days - 1);
  const defaultDate = today < startDate ? startDate : today > last ? last : today;
  return { startDate, days, today, defaultDate };
}

/** "Sun", "Dec 13" or "Sun, Dec 13". */
export function formatDate(date: string, part: "weekday" | "day" | "full"): string {
  const options: Intl.DateTimeFormatOptions =
    part === "weekday"
      ? { weekday: "short" }
      : part === "day"
        ? { month: "short", day: "numeric" }
        : { weekday: "short", month: "short", day: "numeric" };
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(new Date(`${date}T00:00:00Z`));
}
