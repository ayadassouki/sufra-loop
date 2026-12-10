"use client";

import { useState } from "react";
import { CoveredNote } from "@/components/CoveredNote";
import { EventInfo } from "@/components/EventInfo";
import { StatusBlock } from "@/components/StatusBlock";
import { appConfig, limits } from "@/lib/config";
import type { Tonight } from "@/lib/types";
import { useTonight } from "@/lib/useTonight";

type Done = { name: string; plates: number; covered: boolean };

export default function SponsorPage() {
  const { tonight, error: loadError, applyFresh } = useTonight();
  const [amount, setAmount] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [err, setErr] = useState<"amount" | "name" | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  const covered = tonight ? Math.min(tonight.available, tonight.coming) : 0;
  const total = tonight?.coming ?? 0;
  const showForm = !!tonight && !done && !tonight.covered;

  let amountMsg = "";
  if (err === "amount") amountMsg = "Choose how many plates to pledge.";
  else if (showForm && amount) {
    amountMsg =
      covered + amount >= total
        ? `Your +${amount} covers the rest.`
        : `Your +${amount} brings it to ${covered + amount} of ${total} plates.`;
  }

  async function pledge() {
    if (!amount) return setErr("amount");
    if (!name.trim()) return setErr("name");
    setSending(true);
    setSendError(null);
    try {
      const res = await fetch("/api/pledges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName: name, plates: amount }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Couldn't save your pledge. Try again.");
      const fresh = body as Tonight;
      applyFresh(fresh);
      setDone({ name: name.trim(), plates: amount, covered: fresh.covered });
      setAmount(null);
      setErr(null);
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Couldn't save your pledge. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <EventInfo tonight={tonight} />
      <StatusBlock tonight={tonight} pending={showForm ? (amount ?? 0) : 0} />
      {loadError && <p className="error-text">{loadError}</p>}

      {tonight && <hr className="divider" style={{ marginTop: 24 }} />}

      {showForm && (
        <div className="form">
          <h2 id="plate-count" className="label">
            How many plates?
          </h2>
          <div role="group" aria-labelledby="plate-count" className="amount-row">
            {appConfig.quickAmounts.map((n) => (
              <button
                key={n}
                type="button"
                className="btn-amount"
                aria-pressed={amount === n}
                onClick={() => {
                  setAmount(n);
                  if (err === "amount") setErr(null);
                }}
              >
                +{n}
              </button>
            ))}
          </div>
          <p className={`amount-msg${err === "amount" ? " error-text" : ""}`} aria-live="polite">
            {amountMsg}
          </p>

          <label htmlFor="first-name" className="label" style={{ marginTop: 14 }}>
            First name
          </label>
          <input
            id="first-name"
            className={`input${err === "name" ? " is-invalid" : ""}`}
            autoComplete="given-name"
            placeholder="Your first name"
            maxLength={limits.nameMax}
            value={name}
            aria-invalid={err === "name"}
            aria-describedby={err === "name" ? "name-help" : undefined}
            onChange={(e) => {
              setName(e.target.value);
              if (err === "name") setErr(null);
            }}
          />
          {err === "name" && (
            <p id="name-help" className="error-text small">
              Enter your first name to pledge.
            </p>
          )}

          <button
            type="button"
            className="btn-primary"
            style={{ marginTop: 20 }}
            onClick={pledge}
            disabled={sending}
          >
            {sending ? "Pledging…" : "Pledge plates"}
          </button>
          {sendError && <p className="error-text small">{sendError}</p>}
        </div>
      )}

      {done && (
        <div role="status" className="done-note">
          <p className="display-md">Pledge saved</p>
          <p>
            {done.name}, your {done.plates} plates are counted for tonight&apos;s iftar at{" "}
            {tonight?.mosqueName}.{done.covered ? " That covers every plate." : ""}
          </p>
          {!tonight?.covered && (
            <button type="button" className="link-btn" onClick={() => setDone(null)}>
              Pledge more plates
            </button>
          )}
        </div>
      )}

      {tonight?.covered && <CoveredNote tonight={tonight} />}
    </>
  );
}
