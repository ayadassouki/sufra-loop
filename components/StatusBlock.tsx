import type { Night } from "@/lib/types";
import { plates, people } from "@/lib/words";

type Props = {
  night: Night | null;
  /** Plates selected but not pledged yet: drawn as a lighter "ghost" bar ahead of the fill. */
  pending?: number;
  /** Where the plates come from, under the bar. */
  showBreakdown?: boolean;
};

/** The one live number + bar, shared by every screen (the design's StatusBlock). */
export function StatusBlock({ night, pending = 0, showBreakdown = false }: Props) {
  if (!night) {
    return (
      <div className="status-block" role="status">
        <div className="skeleton" style={{ height: 56, width: "80%" }} />
        <div className="skeleton" style={{ height: 16, margin: "18px 0 10px" }} />
        <p className="status-text">Loading the plate count…</p>
      </div>
    );
  }

  const { needed, short, available, confirmed, estimate } = night;
  const ready = Math.min(available, needed);
  const ahead = Math.min(needed, ready + Math.max(0, pending));
  const pct = (n: number) => (needed === 0 ? 0 : (n / needed) * 100);

  const headline =
    needed === 0
      ? night.isPast
        ? "No guests"
        : "No guests yet"
      : short > 0
        ? `Short ${plates(short)}`
        : `${needed === 1 ? "The 1 plate" : `All ${needed} plates`} covered`;
  const barText =
    needed === 0
      ? `${plates(available)} ready so far`
      : `${ready} of ${plates(needed)} covered`;

  return (
    <div className="status-block" aria-live="polite">
      <p className="status-headline">{headline}</p>
      <div
        className="bar"
        role="progressbar"
        aria-label="Plates covered"
        aria-valuemin={0}
        aria-valuemax={Math.max(needed, 1)}
        aria-valuenow={ready}
        aria-valuetext={barText}
      >
        <div className="bar-ghost" style={{ width: `${pct(ahead)}%` }} />
        <div className="bar-fill" style={{ width: `${pct(ready)}%` }} />
      </div>
      <p className="status-text">{barText}</p>
      <dl className="attendance">
        <div>
          <dt>Confirmed guests</dt>
          <dd>{people(confirmed)}</dd>
        </div>
        {estimate !== null && (
          <div className="soft">
            <dt>Organizer&apos;s estimate</dt>
            <dd>{people(estimate)}</dd>
          </div>
        )}
      </dl>
      {estimate !== null && (
        <p className="soft small">
          {estimate > confirmed
            ? `Plates are planned for the estimate until more than ${estimate} people confirm.`
            : "Plates are planned for confirmed guests, who have reached the estimate."}
        </p>
      )}
      {showBreakdown && (
        <p className="soft small breakdown">
          From the masjid {night.mosquePlates} · From pledges {night.pledged}
        </p>
      )}
    </div>
  );
}
