import type { Tonight } from "@/lib/types";

type Props = {
  tonight: Tonight | null;
  /** Plates selected but not pledged yet: drawn as a lighter "ghost" bar ahead of the fill. */
  pending?: number;
  /** Where the plates come from, and expected guests vs. check-ins, under the bar. */
  showBreakdown?: boolean;
};

/** The one live number + bar, shared by every screen (the design's StatusBlock). */
export function StatusBlock({ tonight, pending = 0, showBreakdown = false }: Props) {
  if (!tonight) {
    return (
      <div className="status-block" role="status">
        <div className="skeleton" style={{ height: 56, width: "80%" }} />
        <div className="skeleton" style={{ height: 16, margin: "18px 0 10px" }} />
        <p className="status-text">Loading tonight&apos;s plate count…</p>
      </div>
    );
  }

  const total = tonight.coming;
  const covered = Math.min(tonight.available, total);
  const ahead = Math.min(total, covered + Math.max(0, pending));
  const pct = (n: number) => (total === 0 ? 100 : (n / total) * 100);
  const text = `${covered} of ${total} plates covered`;

  return (
    <div className="status-block" aria-live="polite">
      <p className="status-headline">
        {tonight.short > 0 ? `Short ${tonight.short} ${tonight.short === 1 ? "plate" : "plates"}` : `All ${total} plates covered`}
      </p>
      <div
        className="bar"
        role="progressbar"
        aria-label="Plates covered"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={covered}
        aria-valuetext={text}
      >
        <div className="bar-ghost" style={{ width: `${pct(ahead)}%` }} />
        <div className="bar-fill" style={{ width: `${pct(covered)}%` }} />
      </div>
      <p className="status-text">{text}</p>
      {showBreakdown && (
        <>
          <p className="soft small breakdown">
            From the masjid {tonight.mosquePlates} · From pledges {tonight.pledged}
          </p>
          <p className="soft small">
            Expected guests {tonight.expectedGuests} · Checked in {tonight.checkedIn}
          </p>
        </>
      )}
    </div>
  );
}
