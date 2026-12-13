/** Browser-only helpers that remember this device's check-in (one per device). */
const DEVICE_KEY = "sufra-device-id";
const CHECKED_IN_KEY = "sufra-checked-in-run";

let memoryId: string | undefined; // used when the browser blocks localStorage

function newUuid(): string {
  // crypto.randomUUID only exists on https and localhost, so build a v4 UUID by hand.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

export function getDeviceId(): string {
  try {
    const saved = localStorage.getItem(DEVICE_KEY);
    if (saved) return saved;
    const id = (memoryId ??= newUuid());
    localStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    return (memoryId ??= newUuid());
  }
}

/** The run (night) this device checked in to, if any. */
export function getCheckedInRun(): string | null {
  try {
    return localStorage.getItem(CHECKED_IN_KEY);
  } catch {
    return null;
  }
}

export function saveCheckedInRun(runId: string): void {
  try {
    localStorage.setItem(CHECKED_IN_KEY, runId);
  } catch {
    // The server still counts this device only once.
  }
}
