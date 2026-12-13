"use client";

import { useEffect, useState } from "react";
import { appConfig } from "@/lib/config";
import { getCheckedInRun, getDeviceId, saveCheckedInRun } from "@/lib/device";
import type { Tonight } from "@/lib/types";
import { useTonight } from "@/lib/useTonight";

export default function GuestPage() {
  const { tonight, error: loadError, applyFresh } = useTonight();
  // undefined until this device's saved check-in has been read.
  const [checkedInRun, setCheckedInRun] = useState<string | null | undefined>(undefined);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const read = () => setCheckedInRun(getCheckedInRun());
    read();
    window.addEventListener("storage", read); // a check-in from another tab
    return () => window.removeEventListener("storage", read);
  }, []);

  const ready = tonight !== null && checkedInRun !== undefined;
  const isCheckedIn = ready && checkedInRun === tonight.runId;

  async function checkIn() {
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/checkins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId: getDeviceId() }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Couldn't check you in. Try again.");
      const fresh = body.tonight as Tonight;
      applyFresh(fresh);
      saveCheckedInRun(fresh.runId);
      setCheckedInRun(fresh.runId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't check you in. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="guest-hero">
        <p className="soft small">Tonight&apos;s iftar</p>
        {tonight ? (
          <h1 className="status-headline">Maghrib {tonight.maghribTime.replace(" ", "\u00a0")}</h1>
        ) : (
          <div className="skeleton" style={{ height: 56, width: "80%" }} />
        )}
        <p className="event-name">{tonight?.mosqueName ?? " "}</p>
        {tonight?.isDemo && <p className="soft small">Sample time and location</p>}
      </div>
      <hr className="divider" style={{ marginTop: 24 }} />
      {loadError && <p className="error-text">{loadError}</p>}

      {!ready && (
        <div role="status" className="form">
          <p className="status-text">Loading check-in…</p>
          <div className="skeleton" style={{ height: 56, marginTop: 20 }} />
        </div>
      )}

      {ready && !isCheckedIn && (
        <div className="form">
          <h2 className="guest-title">Check in for iftar</h2>
          <p className="soft">Let the organizer know you&apos;re coming.</p>
          <button
            type="button"
            className="btn-primary"
            style={{ marginTop: 20 }}
            onClick={checkIn}
            disabled={sending}
          >
            {sending ? "Checking in…" : appConfig.guestButtonText}
          </button>
          {error && (
            <p role="alert" className="error-text small">
              {error}
            </p>
          )}
        </div>
      )}

      {isCheckedIn && (
        <div role="status" className="done-note">
          <p className="display-md">You&apos;re counted</p>
          <p>
            See you at iftar at {tonight.mosqueName}. Maghrib is at {tonight.maghribTime}.
          </p>
        </div>
      )}

      {tonight && (
        <p className="status-text" style={{ marginTop: 20 }}>
          {tonight.coming} {tonight.coming === 1 ? "person" : "people"} coming tonight
        </p>
      )}
    </>
  );
}
