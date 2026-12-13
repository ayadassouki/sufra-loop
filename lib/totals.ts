/**
 * The single source of truth for the numbers every screen shows.
 *
 * Expected guests and check-ins describe the SAME people, so they are never added
 * together: we plan for whichever is higher.
 */
export function computeTotals(input: {
  expectedGuests: number;
  checkedIn: number;
  mosquePlates: number;
  pledged: number;
}) {
  const coming = Math.max(input.expectedGuests, input.checkedIn);
  const available = input.mosquePlates + input.pledged;
  const short = Math.max(0, coming - available);
  return { coming, available, short, covered: short === 0 };
}
