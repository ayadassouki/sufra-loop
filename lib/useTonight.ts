"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { appConfig } from "./config";
import type { Tonight } from "./types";

/**
 * Loads tonight's numbers right away, then every few seconds (polling, no websockets).
 * Pauses while the tab is hidden and refreshes as soon as it is visible again.
 */
export function useTonight() {
  const [tonight, setTonight] = useState<Tonight | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Ignores a slow response that arrives after a newer one has been shown.
  const issued = useRef(0);
  const shown = useRef(0);

  const accept = useCallback((data: Tonight) => {
    setTonight(data);
    setError(null);
  }, []);

  const refresh = useCallback(async () => {
    const seq = ++issued.current;
    try {
      const res = await fetch("/api/tonight", { cache: "no-store" });
      const body = await res.json();
      if (seq <= shown.current) return;
      if (!res.ok) throw new Error(body?.error ?? "Could not load tonight.");
      shown.current = seq;
      accept(body as Tonight);
    } catch (err) {
      if (seq <= shown.current) return;
      setError(err instanceof Error ? err.message : "Could not load tonight.");
    }
  }, [accept]);

  /** Use after your own action: shows the server's fresh state at once. */
  const applyFresh = useCallback(
    (data: Tonight) => {
      shown.current = ++issued.current;
      accept(data);
    },
    [accept],
  );

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      if (timer) return;
      void refresh();
      timer = setInterval(() => void refresh(), appConfig.pollIntervalMs);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = undefined;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  return { tonight, error, refresh, applyFresh };
}
