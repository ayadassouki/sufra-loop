"use client";

import { EmptyState } from "@/components/EmptyState";
import { NightPicker } from "@/components/NightPicker";
import { RsvpForm } from "@/components/RsvpForm";
import { formatDate } from "@/lib/dates";
import { useNight } from "@/lib/useNight";
import { people } from "@/lib/words";

export default function GuestPage() {
  const { night, season, error, applyFresh, selectNight } = useNight();

  return (
    <>
      <NightPicker season={season} selected={night?.date ?? null} onSelect={selectNight} />
      <div className="guest-hero">
        <p className="soft small">
          {night ? `Ramadan ${night.day} · ${formatDate(night.date, "full")}` : " "}
        </p>
        {night ? (
          <h1 className="status-headline">Maghrib {night.maghribTime.replace(" ", " ")}</h1>
        ) : (
          <div className="skeleton" style={{ height: 110, width: "80%", margin: "4px 0 6px" }} />
        )}
        <p className="event-name">{night?.mosqueName ?? " "}</p>
        {night?.maghribIsCalculated && <p className="soft small">Time is calculated from Toronto&apos;s sunset</p>}
      </div>
      <hr className="divider" style={{ marginTop: 24 }} />
      {error && <p className="error-text">{error}</p>}

      {!night && !error && (
        <div role="status" className="form">
          <p className="status-text">Loading this night…</p>
          <div className="skeleton" style={{ height: 56, marginTop: 20 }} />
        </div>
      )}

      {night && (
        <>
          {night.isPast ? (
            <p className="soft" style={{ paddingTop: 18 }}>
              This night has passed. Choose another night to RSVP.
            </p>
          ) : (
            <RsvpForm key={night.date} night={night} onSaved={applyFresh} />
          )}

          {night.confirmed > 0 ? (
            <div className="confirmed-count" aria-live="polite">
              <p className="display-md">{people(night.confirmed)} confirmed</p>
              {night.estimate !== null && (
                <p className="soft small">The organizer&apos;s estimate is {night.estimate}.</p>
              )}
            </div>
          ) : (
            !night.isPast && (
              <EmptyState title="No guests yet">Be the first to say you&apos;re coming.</EmptyState>
            )
          )}
        </>
      )}
    </>
  );
}
