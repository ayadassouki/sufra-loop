"use client";

import { useRef, useState } from "react";
import { CoveredNote } from "@/components/CoveredNote";
import { EmptyState } from "@/components/EmptyState";
import { EventInfo } from "@/components/EventInfo";
import { NightPicker } from "@/components/NightPicker";
import { OrganizerTools } from "@/components/OrganizerTools";
import { StatusBlock } from "@/components/StatusBlock";
import { useNight } from "@/lib/useNight";
import { plates } from "@/lib/words";

export default function OrganizerPage() {
  const { night, season, error, refresh, applyFresh, selectNight } = useNight();
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);

  // Pledges already there when a night was opened aren't marked "New".
  const seen = useRef<{ date: string; ids: Set<string> } | null>(null);
  if (night && seen.current?.date !== night.date) {
    seen.current = { date: night.date, ids: new Set(night.pledges.map((p) => p.id)) };
  }

  async function copyLink() {
    if (!night) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/sponsor?night=${night.date}`);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  }

  return (
    <>
      <NightPicker
        season={season}
        selected={night?.date ?? null}
        onSelect={(date, s) => {
          setCopied(null);
          selectNight(date, s);
        }}
      />
      <EventInfo night={night} />
      <StatusBlock night={night} showBreakdown />
      {error && <p className="error-text">{error}</p>}

      {night && (
        <>
          {night.covered && <CoveredNote night={night} />}

          {!night.isPast && (
            <>
              <button type="button" className="btn-primary" style={{ marginTop: 22 }} onClick={copyLink}>
                Copy sponsor link
              </button>
              <p role="status" className={`copy-msg small${copied === "fail" ? " error-text" : ""}`}>
                {copied === "ok"
                  ? `Link for Ramadan ${night.day} copied`
                  : copied === "fail"
                    ? "Couldn't copy the link. Try again."
                    : ""}
              </p>
            </>
          )}

          <hr className="divider" style={{ marginTop: 10 }} />
          <h2 className="label" style={{ margin: "18px 0 4px" }}>
            Pledges
          </h2>
          {night.pledges.length === 0 ? (
            <EmptyState title={night.isPast ? "No pledges" : "No pledges yet"}>
              {night.isPast
                ? "Nobody pledged plates for this night."
                : "Share the sponsor link with families, restaurants and neighbours."}
            </EmptyState>
          ) : (
            <ul className="pledge-list">
              {night.pledges.map((p) => (
                <li key={p.id}>
                  {!seen.current?.ids.has(p.id) && <span className="tag-new">New</span>}
                  <span>
                    +{plates(p.plates)} · {p.firstName}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {night.pledgeCount > night.pledges.length && (
            <p className="soft small breakdown">
              Showing the latest {night.pledges.length} of {night.pledgeCount} pledges.
            </p>
          )}
        </>
      )}

      {night && (
        <>
          <hr className="divider" style={{ marginTop: 24 }} />
          <OrganizerTools night={night} onSaved={applyFresh} onSeasonChanged={refresh} />
        </>
      )}
    </>
  );
}
