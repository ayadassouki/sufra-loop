/**
 * The single source of truth for the numbers every screen shows.
 *
 * Confirmed guests and the organizer's estimate describe the SAME people, so they are
 * never added together: we plan for whichever is higher.
 */
export function computeTotals(input: {
  confirmed: number;
  estimate: number | null;
  mosquePlates: number;
  pledged: number;
}) {
  const needed = Math.max(input.confirmed, input.estimate ?? 0);
  const available = input.mosquePlates + input.pledged;
  const short = Math.max(0, needed - available);
  return { needed, available, short, covered: needed > 0 && short === 0 };
}
