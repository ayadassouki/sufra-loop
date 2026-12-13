/**
 * Product defaults for the options still pending from the Design Studio.
 * Change them here; screens read from this file.
 */
export const appConfig = {
  /** "I'm coming tonight" | "Save me a plate" | "Count me in" */
  guestButtonText: "I'm coming tonight",
  /** What sponsors pledge. Only "plates" is built. */
  pledgeUnit: "plates",
  /**
   * What happens at 0: "thank-you-wall" | "roll-over" | "close".
   * Built: thank-you wall + the sponsor form hides (as in the Claude Design canvas).
   * The API still accepts pledges after 0.
   */
  coveredMode: "thank-you-wall",
  /** Quick pledge buttons on the sponsor screen. */
  quickAmounts: [5, 10, 20],
  /** How often every screen refreshes the numbers. */
  pollIntervalMs: 3000,
} as const;

/** Server-side validation limits (see the permissions table). */
export const limits = {
  pledgeMin: 1,
  pledgeMax: 100,
  nameMax: 30,
  expectedGuestsMin: 1,
  expectedGuestsMax: 2000,
  mosquePlatesMax: 2000,
} as const;
