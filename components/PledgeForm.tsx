"use client";

import { useRef, useState } from "react";
import { appConfig, limits } from "@/lib/config";
import { newUuid } from "@/lib/device";
import { messageOf, send } from "@/lib/send";
import type { Night } from "@/lib/types";
import { plates } from "@/lib/words";

type Props = {
  night: Night;
  amount: number | null;
  setAmount: (n: number | null) => void;
  onPledged: (fresh: Night, pledge: { name: string; plates: number }) => void;
};

export function PledgeForm({ night, amount, setAmount, onPledged }: Props) {
  const [name, setName] = useState("");
  const [err, setErr] = useState<"amount" | "name" | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // The same ID is reused when retrying the same pledge, so it can't count twice.
  const requestId = useRef<string | null>(null);

  const ready = Math.min(night.available, night.needed);
  let amountMsg = "";
  if (err === "amount") amountMsg = "Choose how many plates to pledge.";
  else if (amount) {
    amountMsg =
      night.needed === 0
        ? `Your +${amount} will be ready before anyone has to ask.`
        : ready + amount >= night.needed
          ? `Your +${amount} covers the rest.`
          : `Your +${amount} brings it to ${ready + amount} of ${plates(night.needed)}.`;
  }

  async function pledge() {
    if (sending) return;
    if (!amount) return setErr("amount");
    if (!name.trim()) return setErr("name");
    setSending(true);
    setSendError(null);
    requestId.current ??= newUuid();
    try {
      const fresh = await send<Night>("POST", `/api/nights/${night.date}/pledges`, {
        body: { firstName: name, plates: amount, requestId: requestId.current },
      });
      requestId.current = null;
      onPledged(fresh, { name: name.trim(), plates: amount });
    } catch (e) {
      setSendError(messageOf(e));
    } finally {
      setSending(false);
    }
  }

  return (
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
            disabled={sending}
            onClick={() => {
              setAmount(n);
              requestId.current = null;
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
        disabled={sending}
        aria-invalid={err === "name"}
        aria-describedby={err === "name" ? "name-help" : undefined}
        onChange={(e) => {
          setName(e.target.value);
          requestId.current = null;
          if (err === "name") setErr(null);
        }}
      />
      {err === "name" && (
        <p id="name-help" className="error-text small">
          Enter your first name to pledge.
        </p>
      )}

      <button type="button" className="btn-primary" style={{ marginTop: 20 }} onClick={pledge} disabled={sending}>
        {sending ? "Pledging…" : "Pledge plates"}
      </button>
      {sendError && (
        <p role="alert" className="error-text small">
          {sendError}
        </p>
      )}
    </div>
  );
}
