/** Shared between the API and the screens (safe to import in client code). */
export type Pledge = { id: string; firstName: string; plates: number; createdAt: string };

/** The Ramadan month. Dates are YYYY-MM-DD, in Toronto time. */
export type Season = {
  startDate: string;
  days: 29 | 30;
  today: string;
  /** Today's night, or the closest one when today is outside the month. */
  defaultDate: string;
};

export type Night = {
  season: Season;
  date: string;
  /** Day of Ramadan, from 1. */
  day: number;
  /** Past nights can be viewed but not changed. */
  isPast: boolean;
  isTonight: boolean;
  mosqueName: string;
  maghribTime: string; // as shown, e.g. "4:41 PM"
  /** True until the organizer sets a time: it is Toronto's calculated sunset. */
  maghribIsCalculated: boolean;

  /** People in all active RSVPs. */
  confirmed: number;
  /** How many active RSVPs those people are in. */
  rsvps: number;
  /** The organizer's own guess, or null. Never added to confirmed. */
  estimate: number | null;
  /** Plates to plan for: the higher of confirmed and estimate. */
  needed: number;
  mosquePlates: number;
  pledged: number;
  available: number;
  /** needed − available, never below 0 */
  short: number;
  /** Someone is coming and there are enough plates. */
  covered: boolean;

  /** newest first */
  pledges: Pledge[];
  pledgeCount: number;
  /** This device's RSVP, when the request said which device it is. */
  myPartySize: number | null;
};

/** What an organizer can change. null clears the value. maghribTime is 24-hour "HH:MM". */
export type NightChanges = {
  estimate?: number | null;
  mosquePlates?: number;
  maghribTime?: string | null;
};
