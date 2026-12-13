"use client";

import { useState, type FormEvent } from "react";
import { limits } from "@/lib/config";
import { messageOf, send } from "@/lib/send";
import { toInputTime } from "@/lib/time";
import type { Night, NightChanges } from "@/lib/types";

type Field = "estimate" | "mosquePlates" | "maghribTime";

/** Lets the organizer edit one night. Unsaved typing isn't overwritten by live updates. */
export function NightForm({
  night,
  onSaved,
  onError,
}: {
  night: Night;
  onSaved: (fresh: Night) => void;
  onError: (err: unknown) => void;
}) {
  const [draft, setDraft] = useState<Partial<Record<Field, string>>>({});
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const saved: Record<Field, string> = {
    estimate: night.estimate === null ? "" : String(night.estimate),
    mosquePlates: String(night.mosquePlates),
    maghribTime: toInputTime(night.maghribTime),
  };
  const value = (f: Field) => draft[f] ?? saved[f];
  const changed = (f: Field) => draft[f] !== undefined && draft[f].trim() !== saved[f];
  const anyChanged = changed("estimate") || changed("mosquePlates") || changed("maghribTime");

  function edit(f: Field, text: string) {
    setDraft((d) => ({ ...d, [f]: text }));
    setErrors((e) => ({ ...e, [f]: undefined }));
    setMessage(null);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (saving || !anyChanged) return;

    // Send only what changed, so two organizers don't undo each other's edits.
    const changes: NightChanges = {};
    const problems: Partial<Record<Field, string>> = {};
    const number = (f: "estimate" | "mosquePlates", min: number, max: number) => {
      if (!changed(f)) return;
      const text = value(f).trim();
      const n = Number(text);
      if (f === "estimate" && text === "") changes.estimate = null;
      else if (!/^\d+$/.test(text) || n < min || n > max) problems[f] = `Enter a number from ${min} to ${max}.`;
      else changes[f] = n;
    };
    number("estimate", limits.estimateMin, limits.estimateMax);
    number("mosquePlates", 0, limits.mosquePlatesMax);
    // A blank time goes back to the calculated one.
    if (changed("maghribTime")) changes.maghribTime = value("maghribTime") || null;
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setSaving(true);
    setMessage(null);
    try {
      onSaved(await send<Night>("PATCH", `/api/nights/${night.date}`, { body: changes }));
      setDraft({});
      setMessage({ ok: true, text: "Saved" });
    } catch (err) {
      setMessage({ ok: false, text: messageOf(err) });
      onError(err);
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
        placeholder={f === "estimate" ? "No estimate" : undefined}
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
      {field("mosquePlates", "Plates from the masjid")}
      {field(
        "estimate",
        "Estimated guests (optional)",
        "Your guess, for guests who don't RSVP. It's never added to confirmed guests: plates are planned for whichever is higher.",
      )}
      {field(
        "maghribTime",
        "Maghrib time",
        night.maghribIsCalculated ? "Calculated from Toronto's sunset. Change it if your masjid's time is different." : undefined,
      )}
      <button type="submit" className="btn-secondary" disabled={saving || !anyChanged}>
        {saving ? "Saving…" : "Save changes"}
      </button>
      <p role="status" className={`copy-msg small${message && !message.ok ? " error-text" : ""}`}>
        {message?.text}
      </p>
    </form>
  );
}
