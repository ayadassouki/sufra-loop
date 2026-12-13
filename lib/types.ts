/** Shared between the API and the screens (safe to import in client code). */
export type Pledge = {
  id: string;
  firstName: string;
  plates: number;
  isSample: boolean;
  createdAt: string;
};

export type Tonight = {
  mosqueName: string;
  date: string; // YYYY-MM-DD
  maghribTime: string; // as shown, e.g. "6:04 PM"
  /** The organizer's estimate. Never added to check-ins. */
  expectedGuests: number;
  /** Guests who actually tapped the check-in button. */
  checkedIn: number;
  /** The higher of expectedGuests and checkedIn: how many plates are needed. */
  coming: number;
  mosquePlates: number;
  pledged: number;
  available: number;
  /** people coming − plates available, never below 0 */
  short: number;
  covered: boolean;
  /** Sample night: only a demo can be reset. */
  isDemo: boolean;
  /** Changes on every reset, so a device can check in again afterwards. */
  runId: string;
  /** What "Reset demo" would remove (everything except the sample rows). */
  addedSinceReset: { pledges: number; checkins: number };
  /** newest first */
  pledges: Pledge[];
};

/** The fields an organizer can change. maghribTime is 24-hour "HH:MM". */
export type TonightChanges = {
  expectedGuests?: number;
  mosquePlates?: number;
  maghribTime?: string;
};
