"use client";

import { useEffect, useRef } from "react";
import { addDays, formatDate } from "@/lib/dates";
import type { Season } from "@/lib/types";

type Props = {
  season: Season | null;
  /** null while the chosen night loads */
  selected: string | null;
  onSelect: (date: string, season: Season) => void;
};

/** The month as one swipeable row. Opens centred on the selected night. */
export function NightPicker({ season, selected, onSelect }: Props) {
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = row.current;
    const chip = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    // Moves only the row, never the page.
    if (el && chip) el.scrollLeft = chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2;
  }, [selected]);

  if (!season) return <div className="night-picker skeleton" style={{ height: 76 }} />;

  return (
    <div ref={row} className="night-picker" role="group" aria-label="Choose a night of Ramadan">
      {Array.from({ length: season.days }, (_, i) => {
        const date = addDays(season.startDate, i);
        const isTonight = date === season.today;
        return (
          <button
            key={date}
            type="button"
            className={`night-chip${date < season.today ? " is-past" : ""}`}
            aria-pressed={date === selected}
            aria-label={`Ramadan ${i + 1}, ${formatDate(date, "full")}${isTonight ? ", tonight" : ""}`}
            onClick={() => onSelect(date, season)}
          >
            <span className="night-when">{isTonight ? "Tonight" : formatDate(date, "weekday")}</span>
            <span className="night-number">{i + 1}</span>
            <span className="night-when">{formatDate(date, "day")}</span>
          </button>
        );
      })}
    </div>
  );
}
