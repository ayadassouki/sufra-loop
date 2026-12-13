"use client";

import { useState } from "react";
import { PartyCounter } from "@/components/PartyCounter";
import { limits } from "@/lib/config";
import { formatDate } from "@/lib/dates";
import { getDeviceId } from "@/lib/device";
import { messageOf, send } from "@/lib/send";
import type { Night } from "@/lib/types";
import { people } from "@/lib/words";

/** A guest's RSVP for one night: make it, change the number of people, or cancel. */
export function RsvpForm({ night, onSaved }: { night: Night; onSaved: (fresh: Night) => void }) {
  const mine = night.myPartySize;
  const [count, setCount] = useState(1);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<"save" | "cancel" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: "save" | "cancel") {
    if (busy) return;
    if (kind === "cancel" && !window.confirm(`Cancel your RSVP for ${people(mine ?? 1)}?`)) return;
    setBusy(kind);
    setError(null);
    try {
      const fresh = await send<Night>(kind === "save" ? "PUT" : "DELETE", `/api/nights/${night.date}/rsvp`, {
        deviceId: getDeviceId(),
        body: kind === "save" ? { partySize: count } : undefined,
      });
      onSaved(fresh);
      setEditing(false);
      if (kind === "cancel") setCount(1);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(null);
    }
  }

  // Based on the latest count, so very fast taps all register.
  const step = (by: 1 | -1) => setCount((n) => Math.min(limits.partyMax, Math.max(limits.partyMin, n + by)));

  const problem = error && (
    <p role="alert" className="error-text small">
      {error}
    </p>
  );

  if (mine !== null && !editing) {
    return (
      <div className="done-note">
        <div role="status">
          <p className="display-md">You&apos;re counted</p>
          <p>
            {mine === 1 ? "Just you" : `${people(mine)}, including you`}. See you at iftar
            {night.isTonight ? " tonight" : ` on ${formatDate(night.date, "full")}`}.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          style={{ marginTop: 16 }}
          disabled={busy !== null}
          onClick={() => {
            setCount(mine);
            setError(null);
            setEditing(true);
          }}
        >
          Change number of people
        </button>
        <button type="button" className="link-btn" disabled={busy !== null} onClick={() => run("cancel")}>
          {busy === "cancel" ? "Cancelling…" : "Cancel RSVP"}
        </button>
        {problem}
      </div>
    );
  }

  return (
    <div className="form">
      <h2 className="guest-title">How many people are coming?</h2>
      <p className="soft">Count yourself too.</p>
      <PartyCounter value={count} onStep={step} disabled={busy !== null} />
      <button type="button" className="btn-primary" onClick={() => run("save")} disabled={busy !== null}>
        {busy === "save"
          ? "Saving…"
          : mine !== null
            ? "Save"
            : `${count === 1 ? "I'm" : "We're"} coming${night.isTonight ? " tonight" : ""}`}
      </button>
      {mine !== null && (
        <button type="button" className="link-btn" disabled={busy !== null} onClick={() => setEditing(false)}>
          Keep {people(mine)}
        </button>
      )}
      {problem}
    </div>
  );
}
