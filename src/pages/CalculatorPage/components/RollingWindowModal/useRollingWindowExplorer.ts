import { useMemo, useState } from "react";
import type { Traveler, VisaRegion } from "@/types";
import {
  JURISDICTION_PALETTE,
  nextFreeJurisdictionColor,
} from "@/features/calculator/utils/jurisdictionColours";
import {
  addDays,
  differenceInCalendarDays,
  formatDate,
  isValidDateString,
  parseDate,
  todayISO,
} from "@/features/calculator/utils/dates";
import {
  buildTravelerTimelines,
  clampDate,
  countTripsOutside,
  fitBounds,
  listExplorerDestinations,
  longestWindowDays,
  type DateBounds,
} from "@/features/calculator/utils/rollingWindowExplorer";

/**
 * The rolling window explorer's selections and everything derived from them,
 * shared by the desktop dialog and the phone view. The component calling it
 * stays mounted while the explorer is closed, so reopening it keeps where the
 * user left off.
 */

export interface ActiveDestination {
  region: VisaRegion;
  color: string;
}

export const MAX_ACTIVE = JURISDICTION_PALETTE.length;
export const MIN_RANGE_DAYS = 30;
export const DATE_FORMAT = "dd/MM/yy";

// Typed years pass through values like 0002 on the way to 2024; ignore those.
const MIN_YEAR = 1990;
const MAX_YEAR = 2100;

function isUsableDate(s: string): boolean {
  if (!isValidDateString(s)) return false;
  const year = parseDate(s).getFullYear();
  return year >= MIN_YEAR && year <= MAX_YEAR;
}

export const fmtLong = (iso: string) =>
  parseDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function useRollingWindowExplorer(travelers: Traveler[]) {
  const today = todayISO();

  // null = not chosen yet: the most-visited rolling-window destination.
  const [chosen, setChosen] = useState<ActiveDestination[] | null>(null);
  const [hiddenTravelerIds, setHiddenTravelerIds] = useState<string[]>([]);
  // null = fit to every trip of the visible travelers.
  const [customBounds, setCustomBounds] = useState<DateBounds | null>(null);
  // null = today (clamped into the bounds).
  const [chosenWindowEnd, setChosenWindowEnd] = useState<string | null>(null);

  const visibleTravelers = useMemo(
    () => travelers.filter((t) => !hiddenTravelerIds.includes(t.id)),
    [travelers, hiddenTravelerIds],
  );
  const hiddenTripCount = travelers
    .filter((t) => hiddenTravelerIds.includes(t.id))
    .reduce((n, t) => n + t.trips.length, 0);

  // ── Date range, then the destinations inside it ────────────────────────────
  const fittedBounds = useMemo(
    () =>
      fitBounds(
        visibleTravelers.flatMap((t) => t.trips),
        longestWindowDays(visibleTravelers, today),
      ),
    [visibleTravelers, today],
  );
  const bounds = customBounds ?? fittedBounds;
  const windowEnd = clampDate(chosenWindowEnd ?? today, bounds);
  const totalDays = differenceInCalendarDays(parseDate(bounds.end), parseDate(bounds.start));
  const windowEndIndex = differenceInCalendarDays(parseDate(windowEnd), parseDate(bounds.start));

  // Only rolling-window destinations are offered; trips elsewhere stay on
  // the timeline as ghosts.
  const destinations = useMemo(
    () => listExplorerDestinations(visibleTravelers, today, bounds).filter((d) => d.supported),
    [visibleTravelers, today, bounds],
  );
  const supported = destinations.map((d) => d.region);
  const outsideCount = countTripsOutside(visibleTravelers, bounds);

  const active: ActiveDestination[] = chosen
    ? chosen.filter((c) => supported.includes(c.region))
    : supported.slice(0, 1).map((region) => ({ region, color: JURISDICTION_PALETTE[0] }));
  const regionColors = new Map(active.map((a) => [a.region, a.color]));
  const rollingRegions = new Set(supported);

  const timelines = buildTravelerTimelines(
    visibleTravelers,
    active.map((a) => a.region),
    windowEnd,
  );

  // ── Handlers ────────────────────────────────────────────────────────────────

  function toggleRegion(region: VisaRegion) {
    if (regionColors.has(region)) {
      setChosen(active.filter((a) => a.region !== region));
      return;
    }
    const color = nextFreeJurisdictionColor(active.map((a) => a.color));
    if (color) setChosen([...active, { region, color }]);
  }

  function toggleTraveler(id: string) {
    setHiddenTravelerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function setBound(which: keyof DateBounds, date: Date | null) {
    // The picker reports partial or invalid entries while typing; skip those.
    if (!date || Number.isNaN(date.getTime())) return;
    const value = formatDate(date);
    if (!isUsableDate(value)) return;
    const next = { ...bounds, [which]: value };
    if (differenceInCalendarDays(parseDate(next.end), parseDate(next.start)) < MIN_RANGE_DAYS) return;
    setCustomBounds(next);
  }

  /** Moves the window end to the day `index` days after the range start. */
  function setWindowEndIndex(index: number) {
    const clamped = Math.min(Math.max(index, 0), totalDays);
    setChosenWindowEnd(formatDate(addDays(parseDate(bounds.start), clamped)));
  }

  const hasTrips = travelers.some((t) => t.trips.length > 0);
  const emptyMessage = !hasTrips
    ? "Add a trip to a destination with a rolling window (such as the Schengen Area) to see it here."
    : visibleTravelers.length === 0
      ? "Pick at least one traveler."
      : null;
  const hint =
    supported.length === 0
      ? "No trips to a destination with a rolling window in this date range."
      : active.length === 0
        ? "Pick a destination to see its rolling window."
        : null;

  return {
    travelers,
    today,
    hiddenTravelerIds,
    hiddenTripCount,
    bounds,
    isCustomBounds: customBounds !== null,
    fitToAllTrips: () => setCustomBounds(null),
    setBound,
    windowEnd,
    setWindowEnd: setChosenWindowEnd,
    totalDays,
    windowEndIndex,
    setWindowEndIndex,
    canJumpToToday: windowEnd !== today && today >= bounds.start && today <= bounds.end,
    destinations,
    outsideCount,
    active,
    regionColors,
    rollingRegions,
    timelines,
    toggleRegion,
    toggleTraveler,
    emptyMessage,
    hint,
  };
}

export type RollingWindowExplorerState = ReturnType<typeof useRollingWindowExplorer>;
