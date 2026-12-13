"use client";

import { useEffect, useState, type FormEvent } from "react";
import { NightForm } from "@/components/NightForm";
import { messageOf, send, SendError } from "@/lib/send";
import type { Night } from "@/lib/types";

/** Everything that changes a night sits behind the passcode. The server checks it on every change. */
export function OrganizerTools({
  night,
  onSaved,
  onSeasonChanged,
}: {
  night: Night;
  onSaved: (fresh: Night) => void;
  onSeasonChanged: () => void;
}) {
  const [unlocked, setUnlocked] = useState<boolean | null>(null);
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState<"unlock" | "clear" | "days" | "lock" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    fetch("/api/organizer/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((s) => current && setUnlocked(s.unlocked === true))
      .catch(() => current && setUnlocked(false));
    return () => {
      current = false;
    };
  }, []);

  function failed(err: unknown) {
    setError(messageOf(err));
    if (err instanceof SendError && err.status === 401) setUnlocked(false);
  }

  async function run(kind: NonNullable<typeof busy>, action: () => Promise<void>) {
    if (busy) return;
    setBusy(kind);
    setError(null);
    try {
      await action();
    } catch (err) {
      failed(err);
    } finally {
      setBusy(null);
    }
  }

  const problem = error && (
    <p role="alert" className="error-text small">
      {error}
    </p>
  );

  if (unlocked === null) return <div className="skeleton" style={{ height: 52, margin: "18px 0" }} />;

  if (!unlocked) {
    const unlock = (e: FormEvent) => {
      e.preventDefault();
      void run("unlock", async () => {
        await send("POST", "/api/organizer/session", { body: { passcode } });
        setPasscode("");
        setUnlocked(true);
      });
    };
    return (
      <form onSubmit={unlock} className="tonight-form" style={{ paddingBottom: 18 }}>
        <div className="field">
          <label htmlFor="passcode" className="label">
            Organizer passcode
          </label>
          <input
            id="passcode"
            className="input"
            type="password"
            autoComplete="off"
            maxLength={200}
            value={passcode}
            disabled={busy !== null}
            onChange={(e) => {
              setPasscode(e.target.value);
              setError(null);
            }}
          />
          {problem || <p className="soft small">Needed to change plates, estimates and Maghrib times.</p>}
        </div>
        <button type="submit" className="btn-secondary" disabled={busy !== null || !passcode.trim()}>
          {busy === "unlock" ? "Checking…" : "Unlock editing"}
        </button>
      </form>
    );
  }

  const setDays = (days: 29 | 30) => {
    if (days === night.season.days) return;
    if (days === 29 && !window.confirm("Change to 29 days? Night 30 will be hidden. Its RSVPs and pledges are kept, and come back if you switch to 30."))
      return;
    void run("days", async () => {
      await send("PATCH", "/api/season", { body: { days } });
      onSeasonChanged();
    });
  };

  const clear = () => {
    const { rsvps, pledgeCount } = night;
    const question =
      `Clear Ramadan ${night.day}? This removes ${rsvps} ${rsvps === 1 ? "RSVP" : "RSVPs"} and ` +
      `${pledgeCount} ${pledgeCount === 1 ? "pledge" : "pledges"} from the night, and sets its plates and estimate back to empty. ` +
      "Other nights aren't affected.";
    if (!window.confirm(question)) return;
    void run("clear", async () => {
      onSaved(await send<Night>("POST", `/api/nights/${night.date}/clear`, { body: { rsvps, pledges: pledgeCount } }));
    });
  };

  return (
    <>
      {night.isPast ? (
        <p className="soft" style={{ padding: "18px 0" }}>
          This night has passed, so it can only be viewed.
        </p>
      ) : (
        <NightForm key={night.date} night={night} onSaved={onSaved} onError={(e) => e instanceof SendError && e.status === 401 && failed(e)} />
      )}
      <div className="field" style={{ paddingBottom: 18 }}>
        <p id="month-length" className="label">
          Days in this Ramadan
        </p>
        <div role="group" aria-labelledby="month-length" className="amount-row">
          {([29, 30] as const).map((d) => (
            <button
              key={d}
              type="button"
              className="btn-amount"
              aria-pressed={night.season.days === d}
              disabled={busy !== null}
              onClick={() => setDays(d)}
            >
              {d}
            </button>
          ))}
        </div>
        {problem}
        <div className="tool-links">
          {!night.isPast && (
            <button type="button" className="link-btn" disabled={busy !== null} onClick={clear}>
              {busy === "clear" ? "Clearing…" : "Clear this night"}
            </button>
          )}
          <button
            type="button"
            className="link-btn"
            disabled={busy !== null}
            onClick={() =>
              run("lock", async () => {
                await send("DELETE", "/api/organizer/session");
                setUnlocked(false);
              })
            }
          >
            Lock editing
          </button>
        </div>
      </div>
    </>
  );
}
