"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { appConfig } from "./config";
import { isDate } from "./dates";
import { getDeviceId } from "./device";
import type { Night, Season } from "./types";

/**
 * Loads one night right away, then every few seconds (polling, no websockets).
 * Starts on tonight, or on ?night=YYYY-MM-DD. Pauses while the tab is hidden.
 */
export function useNight() {
  const [night, setNight] = useState<Night | null>(null);
  const [season, setSeason] = useState<Season | null>(null);
  const [error, setError] = useState<string | null>(null);

  // "tonight" follows the calendar if the page stays open past midnight.
  const wanted = useRef<string>("tonight");
  // Ignores a slow response that arrives after a newer one, or for another night.
  const issued = useRef(0);
  const shown = useRef(0);

  const accept = useCallback((data: Night, seq: number) => {
    shown.current = seq;
    setNight(data);
    setSeason(data.season);
    setError(null);
  }, []);

  const refresh = useCallback(async () => {
    const seq = ++issued.current;
    const date = wanted.current;
    const stale = () => seq <= shown.current || date !== wanted.current;
    try {
      const res = await fetch(`/api/nights/${date}`, {
        cache: "no-store",
        headers: { "x-device-id": getDeviceId() },
      });
      const body = await res.json();
      if (stale()) return;
      if (res.status === 404 && date !== "tonight") {
        // An old link, or night 30 after the month became 29 days.
        wanted.current = "tonight";
        window.history.replaceState(null, "", window.location.pathname);
        setNight(null);
        void refresh();
        return;
      }
      if (!res.ok) throw new Error(body?.error);
      accept(body as Night, seq);
    } catch {
      if (!stale()) setError("Couldn't load the latest numbers. Trying again…");
    }
  }, [accept]);

  /** Use after your own action: shows the server's fresh numbers at once. */
  const applyFresh = useCallback(
    (data: Night) => {
      const current = wanted.current === "tonight" ? data.season.defaultDate : wanted.current;
      if (data.date === current) accept(data, ++issued.current);
      else void refresh(); // the visitor has moved to another night since
    },
    [accept, refresh],
  );

  const selectNight = useCallback(
    (date: string, currentSeason: Season) => {
      const next = date === currentSeason.defaultDate ? "tonight" : date;
      if (next === wanted.current) return;
      wanted.current = next;
      const query = next === "tonight" ? "" : `?night=${next}`;
      window.history.replaceState(null, "", window.location.pathname + query);
      setNight(null);
      void refresh();
    },
    [refresh],
  );

  useEffect(() => {
    const linked = new URLSearchParams(window.location.search).get("night");
    if (isDate(linked)) wanted.current = linked;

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

  return { night, season, error, refresh, applyFresh, selectNight };
}
