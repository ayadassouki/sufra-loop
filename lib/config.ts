/** Product defaults. Change them here; screens read from this file. */
export const appConfig = {
  /** Quick pledge buttons on the sponsor screen. */
  quickAmounts: [5, 10, 20],
  /** How often every screen refreshes the numbers. */
  pollIntervalMs: 3000,
} as const;

/** Limits checked on the server (and shown in the forms). */
export const limits = {
  partyMin: 1,
  partyMax: 15,
  pledgeMin: 1,
  pledgeMax: 100,
  nameMax: 30,
  estimateMin: 1,
  estimateMax: 2000,
  mosquePlatesMax: 2000,
} as const;
