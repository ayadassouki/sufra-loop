import type { Night } from "@/lib/types";

/** Thank-you wall shown when the gap reaches 0. */
export function CoveredNote({ night }: { night: Night }) {
  const names = Array.from(new Set(night.pledges.map((p) => p.firstName)));
  return (
    <div className="covered-note" role="status">
      <p className="display-md">Fully covered{night.isTonight ? " tonight" : ""}!</p>
      <p>
        JazakAllahu khayran. There&apos;s a plate for everyone expected at {night.mosqueName}. If more
        guests join, the count opens again.
      </p>
      {names.length > 0 && (
        <>
          <p className="label">{night.isTonight ? "Tonight's sponsors" : "Sponsors"}</p>
          <ul className="name-list">
            {names.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
