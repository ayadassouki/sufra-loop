"use client";

import { useRef, useState } from "react";
import { CoveredNote } from "@/components/CoveredNote";
import { EventInfo } from "@/components/EventInfo";
import { StatusBlock } from "@/components/StatusBlock";
import { TonightForm } from "@/components/TonightForm";
import type { Tonight } from "@/lib/types";
import { useTonight } from "@/lib/useTonight";

export default function OrganizerPage() {
  const { tonight, error: loadError, applyFresh } = useTonight();
  const [copied, setCopied] = useState<"ok" | "fail" | null>(null);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pledges already there when the page opened (or after a reset) aren't marked "New".
  const seen = useRef<Set<string> | null>(null);
  if (tonight && seen.current === null) seen.current = new Set(tonight.pledges.map((p) => p.id));

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/sponsor`);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  }

  async function resetDemo() {
    if (!tonight) return;
    const { pledges, checkins } = tonight.addedSinceReset;
    const question =
      "Reset the demo to the sample data? This undoes any changes to tonight's numbers and permanently removes " +
      `${pledges} added ${pledges === 1 ? "pledge" : "pledges"} and ` +
      `${checkins} added ${checkins === 1 ? "check-in" : "check-ins"}.`;
    if (!window.confirm(question)) return;
    setResetting(true);
    setError(null);
    try {
      const res = await fetch("/api/demo/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId: tonight.runId }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Couldn't reset the demo.");
      const fresh = body as Tonight;
      seen.current = new Set(fresh.pledges.map((p) => p.id));
      applyFresh(fresh);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't reset the demo.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <>
      <EventInfo tonight={tonight} />
      <StatusBlock tonight={tonight} showBreakdown />
      {loadError && <p className="error-text">{loadError}</p>}

      {tonight && (
        <>
          {tonight.covered && <CoveredNote tonight={tonight} />}

          <button type="button" className="btn-primary" style={{ marginTop: 22 }} onClick={copyLink}>
            Copy sponsor link
          </button>
          <p
            role="status"
            className={`copy-msg small${copied === "fail" ? " error-text" : ""}`}
          >
            {copied === "ok" ? "Sponsor link copied" : copied === "fail" ? "Couldn't copy the link. Try again." : ""}
          </p>

          <hr className="divider" style={{ marginTop: 10 }} />
          {/* A reset changes runId, which also clears any unsaved edits. */}
          <TonightForm key={tonight.runId} tonight={tonight} onSaved={applyFresh} />
          <hr className="divider" />
          <h2 className="label" style={{ margin: "18px 0 4px" }}>
            Pledges
          </h2>
          {tonight.pledges.length === 0 ? (
            <p className="soft">No pledges yet. Copy the sponsor link and share it with people who want to help.</p>
          ) : (
            <ul className="pledge-list">
              {tonight.pledges.map((p) => (
                <li key={p.id}>
                  {!seen.current?.has(p.id) && <span className="tag-new">New</span>}
                  <span>
                    +{p.plates} plates · {p.firstName}
                    {p.isSample && " (sample)"}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {error && <p className="error-text small">{error}</p>}
          {tonight.isDemo && (
            <button type="button" className="link-btn" style={{ marginTop: 24 }} onClick={resetDemo} disabled={resetting}>
              {resetting ? "Resetting…" : "Reset demo"}
            </button>
          )}
        </>
      )}
    </>
  );
}
