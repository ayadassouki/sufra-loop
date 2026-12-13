/**
 * Browser-only. A random ID that ties this device to its own RSVPs. It works like a key:
 * whoever holds it can change them, so the API never sends it to anyone.
 */
const DEVICE_KEY = "sufra-device-id";

let memoryId: string | undefined; // used when the browser blocks localStorage

export function newUuid(): string {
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
