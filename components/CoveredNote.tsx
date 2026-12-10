import type { Tonight } from "@/lib/types";

/** Thank-you wall shown when the gap reaches 0. */
export function CoveredNote({ tonight }: { tonight: Tonight }) {
  const names = Array.from(new Set(tonight.pledges.map((p) => p.firstName)));
  return (
    <div className="covered-note" role="status">
      <p className="display-md">Fully covered tonight!</p>
      <p>
        JazakAllahu khayran. All {tonight.coming} plates at {tonight.mosqueName} are covered. No more
        pledges are needed tonight.
      </p>
      {names.length > 0 && (
        <>
          <p className="label">Tonight&apos;s sponsors</p>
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
