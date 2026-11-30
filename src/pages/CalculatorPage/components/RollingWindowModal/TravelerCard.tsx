import Box from "@mui/material/Box";
import { alpha } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { tokens } from "@/styles/theme";
import type { VisaRegion } from "@/types";
import { VISA_REGION_LABELS } from "@/types";
import {
  rowWindowStats,
  tripDaysInWindow,
  tripLength,
  tripOverlaps,
  type DateBounds,
  type TravelerTimeline,
} from "@/features/calculator/utils/rollingWindowExplorer";
import { parseDate } from "@/features/calculator/utils/dates";
import { fmtLong, plural } from "./useRollingWindowExplorer";

/** "10 Jun – 18 Jul 2026": the start's year only when it differs. */
function fmtRange(entry: string, exit: string | undefined): string {
  if (!exit) return `${fmtLong(entry)} – ongoing`;
  const sameYear = parseDate(entry).getFullYear() === parseDate(exit).getFullYear();
  const start = sameYear
    ? parseDate(entry).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
    : fmtLong(entry);
  return `${start} – ${fmtLong(exit)}`;
}

export const CARD_SX = {
  bgcolor: tokens.white,
  border: `1px solid ${tokens.border}`,
  borderRadius: "16px",
  p: "20px 24px",
  boxShadow: "0 8px 30px rgba(0,0,0,0.06)",
} as const;

// ─── Traveler card ────────────────────────────────────────────────────────────

const CELL_SX = {
  py: "8px",
  px: 0,
  textAlign: "right",
  fontFamily: tokens.fontBody,
  fontSize: "0.75rem",
  borderTop: "1px solid #edf1f4",
  verticalAlign: "top",
} as const;

function Dot({ color }: { color: string }) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{ display: "inline-block", width: 8, height: 8, borderRadius: "2px", bgcolor: color, flexShrink: 0 }}
    />
  );
}

/**
 * A traveler's standing in each active destination they've been to in the
 * range (days used of the allowance, in their own window), then those trips
 * with the days each one contributes to the window.
 */
export function TravelerCard({
  timeline,
  regionColors,
  bounds,
  windowEnd,
  compact = false,
}: {
  timeline: TravelerTimeline;
  regionColors: ReadonlyMap<VisaRegion, string>;
  bounds: DateBounds;
  windowEnd: string;
  /** Phone layout: the trip's full length moves under its title, leaving two columns. */
  compact?: boolean;
}) {
  const columns = compact ? ["Trip", "In window"] : ["Trip", "Full trip", "In window"];
  const jurisdictions = timeline.jurisdictions
    .map((row) => ({ row, inRange: row.trips.filter((t) => tripOverlaps(t, bounds)) }))
    .filter((j) => j.inRange.length > 0);
  // Trips with days in the window come first, then the rest; each group by date.
  const trips = jurisdictions
    .flatMap(({ row, inRange }) => {
      const stats = rowWindowStats(row, windowEnd);
      return inRange.map((trip) => ({
        row,
        trip,
        counted: stats ? tripDaysInWindow(trip, stats.windowStart, windowEnd) : null,
      }));
    })
    .sort(
      (a, b) =>
        Number((b.counted ?? 0) > 0) - Number((a.counted ?? 0) > 0) ||
        (a.trip.entryDate < b.trip.entryDate ? -1 : 1),
    );

  return (
    <Box sx={{ ...CARD_SX, p: compact ? "14px 16px" : "16px 20px", borderRadius: compact ? "14px" : "16px" }}>
      <Typography sx={{ fontFamily: tokens.fontBody, fontSize: "0.9rem", fontWeight: 700, color: tokens.navy }}>
        {timeline.travelerName}
      </Typography>

      {jurisdictions.length === 0 ? (
        <Typography sx={{ fontFamily: tokens.fontBody, fontSize: "0.75rem", color: tokens.textSoft, mt: "6px" }}>
          No trips to the selected destinations in this date range.
        </Typography>
      ) : (
        <>
          {/* Standing per destination */}
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: "10px", mt: "10px" }}>
            {jurisdictions.map(({ row }) => {
              const color = regionColors.get(row.region) ?? tokens.textGhost;
              const stats = rowWindowStats(row, windowEnd);
              const valueColor = !stats
                ? tokens.textGhost
                : stats.over || stats.remaining === 0
                  ? tokens.redText
                  : stats.remaining < stats.allowance * 0.25
                    ? tokens.amberText
                    : tokens.greenText;
              return (
                <Box
                  key={row.region}
                  sx={{
                    flex: compact ? "1 1 130px" : "1 1 180px",
                    minWidth: 0,
                    p: "9px 12px",
                    borderRadius: "9px",
                    border: `1px solid ${tokens.border}`,
                    borderLeft: `3px solid ${color}`,
                    bgcolor: tokens.offWhite,
                  }}
                >
                  <Typography noWrap={!compact} sx={{ fontFamily: tokens.fontBody, fontSize: "0.72rem", fontWeight: 600, color: tokens.textSoft }}>
                    {VISA_REGION_LABELS[row.region]}
                    {row.limit && ` · ${row.limit.days} in ${row.limit.windowDays}`}
                  </Typography>
                  {stats ? (
                    <>
                      <Typography sx={{ fontFamily: tokens.fontDisplay, fontSize: "1.5rem", lineHeight: 1.15, color: valueColor }}>
                        {stats.daysUsed}
                        <Box component="span" sx={{ fontFamily: tokens.fontBody, fontSize: "0.72rem", color: tokens.textSoft, ml: "4px" }}>
                          / {stats.allowance}
                        </Box>
                      </Typography>
                    </>
                  ) : (
                    <Typography sx={{ fontFamily: tokens.fontBody, fontSize: "0.72rem", color: tokens.textSoft, mt: "4px" }}>
                      {row.noLimitReason}
                    </Typography>
                  )}
                </Box>
              );
            })}
          </Box>

          {/* Trips */}
          <Box
            component="table"
            sx={{ width: "100%", mt: "12px", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums", color: tokens.navy }}
          >
            {/* Visually hidden. "1px", not 1: in sx a bare 1 means 100% */}
            <Box
              component="caption"
              sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}
            >
              {timeline.travelerName}'s trips and the days each counts in the window
            </Box>
            <thead>
              <tr>
                {columns.map((h, i) => (
                  <Box
                    component="th"
                    scope="col"
                    key={h}
                    sx={{
                      pb: "6px",
                      textAlign: i === 0 ? "left" : "right",
                      fontFamily: tokens.fontBody,
                      fontSize: "0.65rem",
                      fontWeight: 500,
                      color: tokens.textSoft,
                      width: i === 0 ? "auto" : compact ? "72px" : "90px",
                    }}
                  >
                    {h}
                  </Box>
                ))}
              </tr>
            </thead>
            <tbody>
              {trips.map(({ row, trip, counted }) => {
                const label = trip.destination?.trim();
                // Aged out (or not yet in): none of its days count in this window.
                const outOfWindow = counted === 0;
                const color = regionColors.get(row.region) ?? tokens.textGhost;
                return (
                  <tr key={trip.id}>
                    <Box component="th" scope="row" sx={{ ...CELL_SX, textAlign: "left", fontWeight: 400 }}>
                      {/* The dot sits on the title's line, centred on it */}
                      <Box
                        component="span"
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontWeight: 650,
                          color: outOfWindow ? tokens.textGhost : undefined,
                          transition: "color 0.15s",
                        }}
                      >
                        <Dot color={outOfWindow ? alpha(color, 0.35) : color} />
                        {label || VISA_REGION_LABELS[trip.region]}
                      </Box>
                      <Box component="span" sx={{ display: "block", pl: "16px", color: tokens.textSoft, fontSize: "0.7rem", mt: "1px" }}>
                        {label && `${VISA_REGION_LABELS[trip.region]} · `}
                        {compact ? (
                          `${fmtRange(trip.entryDate, trip.exitDate)} · ${plural(tripLength(trip), "day", "days")}`
                        ) : (
                          <>
                            {fmtLong(trip.entryDate)} – {trip.exitDate ? fmtLong(trip.exitDate) : "ongoing"}
                          </>
                        )}
                      </Box>
                    </Box>
                    {!compact && (
                      <Box component="td" sx={CELL_SX}>
                        {tripLength(trip)}
                        <Box component="span" sx={{ fontSize: "0.65rem", color: tokens.textSoft }}> days</Box>
                      </Box>
                    )}
                    <Box component="td" sx={CELL_SX}>
                      {counted === null ? (
                        <Box component="span" sx={{ color: tokens.textGhost }}>n/a</Box>
                      ) : (
                        <>
                          <Box
                            component="strong"
                            sx={{ color: counted > 0 ? tokens.greenText : tokens.textGhost, fontSize: "0.88rem" }}
                          >
                            {counted}
                          </Box>
                          <Box component="span" sx={{ fontSize: "0.65rem", color: tokens.textSoft }}>
                            {counted === 1 ? " day" : " days"}
                          </Box>
                        </>
                      )}
                    </Box>
                  </tr>
                );
              })}
            </tbody>
          </Box>
        </>
      )}
    </Box>
  );
}
