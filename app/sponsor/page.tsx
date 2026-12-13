"use client";

import { useState } from "react";
import { CoveredNote } from "@/components/CoveredNote";
import { EmptyState } from "@/components/EmptyState";
import { EventInfo } from "@/components/EventInfo";
import { NightPicker } from "@/components/NightPicker";
import { PledgeForm } from "@/components/PledgeForm";
import { StatusBlock } from "@/components/StatusBlock";
import { formatDate } from "@/lib/dates";
import type { Night, Season } from "@/lib/types";
import { useNight } from "@/lib/useNight";
import { plates } from "@/lib/words";

type Done = { name: string; plates: number };

export default function SponsorPage() {
  const { night, season, error, applyFresh, selectNight } = useNight();
  const [amount, setAmount] = useState<number | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const showForm = !!night && !night.isPast && !done && !night.covered;

  function choose(date: string, s: Season) {
    if (date === night?.date) return;
    setAmount(null);
    setDone(null);
    selectNight(date, s);
  }

  function pledged(fresh: Night, pledge: Done) {
    applyFresh(fresh);
    // Skip the thank-you if the visitor has already moved to another night.
    if (fresh.date === night?.date) setDone(pledge);
    setAmount(null);
  }

  return (
    <>
      <NightPicker season={season} selected={night?.date ?? null} onSelect={choose} />
      <EventInfo night={night} />
      <StatusBlock night={night} pending={showForm ? (amount ?? 0) : 0} />
      {error && <p className="error-text">{error}</p>}

      {night && <hr className="divider" style={{ marginTop: 24 }} />}

      {night?.isPast && (
        <p className="soft" style={{ paddingTop: 18 }}>
          This night has passed. Choose another night to pledge plates.
        </p>
      )}

      {showForm && (
        <>
          <PledgeForm key={night.date} night={night} amount={amount} setAmount={setAmount} onPledged={pledged} />
          {night.pledgeCount === 0 && (
            <EmptyState title="No pledges yet">Be the first to bring plates for this night.</EmptyState>
          )}
        </>
      )}

      {done && night && (
        <div role="status" className="done-note">
          <p className="display-md">Pledge saved</p>
          <p>
            JazakAllahu khayran, {done.name}. Your {plates(done.plates)} {done.plates === 1 ? "is" : "are"} counted for{" "}
            {night.isTonight ? "tonight" : formatDate(night.date, "full")} at {night.mosqueName}.
          </p>
          {!night.covered && (
            <button type="button" className="link-btn" onClick={() => setDone(null)}>
              Pledge more plates
            </button>
          )}
        </div>
      )}

      {night?.covered && <CoveredNote night={night} />}
    </>
  );
}
