import { formatDate } from "@/lib/dates";
import type { Night } from "@/lib/types";

/** "Ramadan 7 · Sun, Dec 13 · Maghrib about 4:41 PM" + the mosque name. */
export function EventInfo({ night }: { night: Night | null }) {
  return (
    <div className="event-info">
      <p className="soft small">
        {night
          ? `Ramadan ${night.day} · ${formatDate(night.date, "full")} · Maghrib ${night.maghribIsCalculated ? "about " : ""}${night.maghribTime}`
          : " "}
      </p>
      <p className="event-name">{night?.mosqueName ?? " "}</p>
    </div>
  );
}
