"use client";

import { limits } from "@/lib/config";

/** Minus and plus around the number of people, including the guest. */
export function PartyCounter({
  value,
  onStep,
  disabled,
}: {
  value: number;
  onStep: (by: 1 | -1) => void;
  disabled: boolean;
}) {
  return (
    <div className="counter" role="group" aria-label="Number of people, including you">
      <button
        type="button"
        className="btn-amount"
        aria-label="One person fewer"
        disabled={disabled || value <= limits.partyMin}
        onClick={() => onStep(-1)}
      >
        −
      </button>
      <output className="counter-value" aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className="btn-amount"
        aria-label="One person more"
        disabled={disabled || value >= limits.partyMax}
        onClick={() => onStep(1)}
      >
        +
      </button>
    </div>
  );
}
