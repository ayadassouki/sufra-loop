/** The single source of truth for the numbers every screen shows. */
export function computeTotals(input: {
  baseGuests: number;
  checkins: number;
  mosquePlates: number;
  pledged: number;
}) {
  const coming = input.baseGuests + input.checkins;
  const available = input.mosquePlates + input.pledged;
  const short = Math.max(0, coming - available);
  const progress = coming === 0 ? 1 : Math.min(1, available / coming);
  return { coming, available, short, progress, covered: short === 0 };
}
