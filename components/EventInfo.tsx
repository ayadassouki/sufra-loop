import type { Tonight } from "@/lib/types";

/** "Tonight's iftar · Maghrib 6:04 PM (sample)" + the mosque name. */
export function EventInfo({ tonight }: { tonight: Tonight | null }) {
  return (
    <div className="event-info">
      <p className="soft small">
        Tonight&apos;s iftar · Maghrib{" "}
        {tonight ? `${tonight.maghribTime}${tonight.isDemo ? " (sample)" : ""}` : "…"}
      </p>
      <p className="event-name">{tonight?.mosqueName ?? " "}</p>
    </div>
  );
}
