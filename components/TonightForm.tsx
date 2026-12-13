"use client";

import { useState, type FormEvent } from "react";
import { limits } from "@/lib/config";
import { toInputTime } from "@/lib/time";
import type { Tonight, TonightChanges } from "@/lib/types";

type Field = "expectedGuests" | "mosquePlates" | "maghribTime";

/** Lets the organizer edit tonight's plan. Unsaved typing isn't overwritten by live updates. */
export function TonightForm({
  tonight,
  onSaved,
}: {
  tonight: Tonight;
  onSaved: (fresh: Tonight) => void;
}) {
  const [draft, setDraft] = useState<Partial<Record<Field, string>>>({});
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const saved: Record<Field, string> = {
    expectedGuests: String(tonight.expectedGuests),
    mosquePlates: String(tonight.mosquePlates),
    maghribTime: toInputTime(tonight.maghribTime),
  };
  const value = (f: Field) => draft[f] ?? saved[f];
  const changed = (f: Field) => draft[f] !== undefined && draft[f].trim() !== saved[f];
  const anyChanged = changed("expectedGuests") || changed("mosquePlates") || changed("maghribTime");

  function edit(f: Field, text: string) {
    setDraft((d) => ({ ...d, [f]: text }));
    setErrors((e) => ({ ...e, [f]: undefined }));
    setMessage(null);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (saving || !anyChanged) return;

    // Send only what changed, so two organizers don't undo each other's edits.
    const changes: TonightChanges = {};
    const problems: Partial<Record<Field, string>> = {};
    const number = (f: "expectedGuests" | "mosquePlates", min: number, max: number) => {
      if (!changed(f)) return;
      const text = value(f).trim();
      const n = Number(text);
      if (!/^\d+$/.test(text) || n < min || n > max) problems[f] = `Enter a number from ${min} to ${max}.`;
      else changes[f] = n;
    };
    number("expectedGuests", limits.expectedGuestsMin, limits.expectedGuestsMax);
    number("mosquePlates", 0, limits.mosquePlatesMax);
    if (changed("maghribTime")) {
      if (value("maghribTime")) changes.maghribTime = value("maghribTime");
      else problems.maghribTime = "Enter a valid time.";
    }
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/tonight", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Couldn't save. Try again.");
      onSaved(body as Tonight);
      setDraft({});
      setMessage({ ok: true, text: "Saved" });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Couldn't save. Try again." });
    } finally {
      setSaving(false);
    }
  }

  const field = (f: Field, label: string, help?: string) => (
    <div className="field">
      <label htmlFor={f} className="label">
        {label}
      </label>
      <input
        id={f}
        className={`input${errors[f] ? " is-invalid" : ""}`}
        type={f === "maghribTime" ? "time" : "text"}
        inputMode={f === "maghribTime" ? undefined : "numeric"}
        autoComplete="off"
        value={value(f)}
        disabled={saving}
        aria-invalid={!!errors[f]}
        aria-describedby={errors[f] || help ? `${f}-help` : undefined}
        onChange={(e) => edit(f, e.target.value)}
      />
      {errors[f] ? (
        <p id={`${f}-help`} className="error-text small">
          {errors[f]}
        </p>
      ) : (
        help && (
          <p id={`${f}-help`} className="soft small">
            {help}
          </p>
        )
      )}
    </div>
  );

  return (
    <form onSubmit={save} noValidate className="tonight-form">
      {field(
        "expectedGuests",
        "Expected guests",
        "Your estimate. Plates needed is this or the number checked in, whichever is higher.",
      )}
      {field("mosquePlates", "Plates from the masjid")}
      {field("maghribTime", "Maghrib time")}
      <button type="submit" className="btn-secondary" disabled={saving || !anyChanged}>
        {saving ? "Saving…" : "Save changes"}
      </button>
      <p role="status" className={`copy-msg small${message && !message.ok ? " error-text" : ""}`}>
        {message?.text}
      </p>
    </form>
  );
}
