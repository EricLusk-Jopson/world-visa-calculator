import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import CheckIcon from "@mui/icons-material/Check";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { tokens } from "@/styles/theme";
import { VISA_REGION_LABELS } from "@/types";
import { addDays, parseDate } from "@/features/calculator/utils/dates";
import { FullScreenSlider } from "@/components/ui/FullScreenSlider";
import { RollingWindowChart } from "./RollingWindowChart";
import { CARD_SX, TravelerCard } from "./TravelerCard";
import {
  DATE_FORMAT,
  MAX_ACTIVE,
  MIN_RANGE_DAYS,
  fmtLong,
  plural,
  type RollingWindowExplorerState,
} from "./useRollingWindowExplorer";

/**
 * The rolling window explorer on a phone: a full-screen frame like the other
 * mobile surfaces. The desktop sidebar becomes rows of chips above the
 * timeline, the timeline puts names above their rows, the traveler cards
 * stack, and the window end date is pinned to the bottom so it can be moved
 * while reading the cards. Same state as the desktop dialog.
 */

interface RollingWindowMobileProps {
  open: boolean;
  onClose: () => void;
  explorer: RollingWindowExplorerState;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const SECTION_HEADING_SX = {
  fontFamily: tokens.fontBody,
  fontSize: "0.68rem",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: tokens.textSoft,
} as const;

const NOTE_SX = {
  fontFamily: tokens.fontBody,
  fontSize: "0.72rem",
  lineHeight: 1.5,
  color: tokens.textSoft,
} as const;

const TEXT_ONLY_BUTTON_SX = {
  p: 0,
  border: "none",
  bgcolor: "transparent",
  color: tokens.greenText,
  fontFamily: tokens.fontBody,
  fontSize: "0.75rem",
  fontWeight: 600,
  cursor: "pointer",
  "&:disabled": { color: tokens.textGhost, cursor: "default" },
} as const;

const DATE_FIELD_SX = {
  width: "100%",
  "& .MuiPickersInputBase-root, & .MuiOutlinedInput-root": {
    fontFamily: tokens.fontBody,
    fontSize: "0.85rem",
    bgcolor: tokens.white,
    borderRadius: "9px",
    pl: "10px",
    pr: "4px",
  },
  "& .MuiPickersSectionList-root, & .MuiOutlinedInput-input": { py: "9px" },
  "& .MuiPickersOutlinedInput-notchedOutline, & fieldset": { borderColor: tokens.border },
  "& .MuiIconButton-root": { p: "4px", mr: 0 },
  "& .MuiSvgIcon-root": { fontSize: "1.1rem" },
} as const;

// The date bar is navy like the top bar, so it reads as controls rather
// than as another card of content.
const CONTROL_BAR_SX = {
  bgcolor: tokens.navy,
  borderTop: "none",
  borderRadius: "16px 16px 0 0",
  boxShadow: "0 -6px 20px rgba(12,30,60,0.18)",
  pt: "14px",
} as const;

const STEP_BUTTON_SX = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: 40,
  height: 40,
  flexShrink: 0,
  borderRadius: "10px",
  border: `1px solid ${alpha(tokens.white, 0.22)}`,
  bgcolor: alpha(tokens.white, 0.08),
  color: tokens.white,
  cursor: "pointer",
  "&:active:not(:disabled)": { bgcolor: alpha(tokens.white, 0.18) },
  "&:disabled": { color: alpha(tokens.white, 0.3), borderColor: alpha(tokens.white, 0.1), cursor: "default" },
} as const;

// ─── Chip ─────────────────────────────────────────────────────────────────────

function Chip({
  checked,
  disabled,
  onToggle,
  color,
  label,
  detail,
}: {
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
  color: string;
  label: string;
  detail?: string;
}) {
  return (
    <Box
      component="button"
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={onToggle}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: "7px",
        flexShrink: 0,
        minHeight: 38,
        px: "12px",
        border: "1px solid",
        borderColor: checked ? alpha(color, 0.5) : tokens.border,
        borderRadius: "100px",
        bgcolor: checked ? alpha(color, 0.09) : tokens.white,
        color: tokens.text,
        fontFamily: tokens.fontBody,
        fontSize: "0.8rem",
        fontWeight: 600,
        whiteSpace: "nowrap",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.45 : 1,
        transition: "background 0.15s, border-color 0.15s",
      }}
    >
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          width: 16,
          height: 16,
          flexShrink: 0,
          borderRadius: "50%",
          border: `1.5px solid ${checked ? color : tokens.textGhost}`,
          bgcolor: checked ? color : "transparent",
          color: tokens.white,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {checked && <CheckIcon sx={{ fontSize: "0.7rem" }} />}
      </Box>
      {label}
      {detail && (
        <Box component="span" sx={{ fontWeight: 500, color: tokens.textSoft }}>
          {detail}
        </Box>
      )}
    </Box>
  );
}

/** A row of chips that scrolls sideways, bleeding to the screen edges. */
function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box role="group" aria-label={label}>
      <Typography sx={{ ...SECTION_HEADING_SX, px: "16px", mb: "8px" }}>{label}</Typography>
      <Box
        sx={{
          display: "flex",
          gap: "8px",
          overflowX: "auto",
          px: "16px",
          pb: "2px",
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function RollingWindowMobile({ open, onClose, explorer }: RollingWindowMobileProps) {
  const {
    travelers,
    today,
    hiddenTravelerIds,
    hiddenTripCount,
    bounds,
    isCustomBounds,
    fitToAllTrips,
    setBound,
    windowEnd,
    setWindowEnd,
    totalDays,
    windowEndIndex,
    setWindowEndIndex,
    canJumpToToday,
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
  } = explorer;

  const scrubber = emptyMessage ? undefined : (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <Box
          component="button"
          type="button"
          aria-label="One day earlier"
          onClick={() => setWindowEndIndex(windowEndIndex - 1)}
          disabled={windowEndIndex <= 0}
          sx={STEP_BUTTON_SX}
        >
          <ChevronLeftIcon />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, textAlign: "center" }}>
          <Typography sx={{ ...SECTION_HEADING_SX, fontSize: "0.62rem", lineHeight: 1.3, color: alpha(tokens.white, 0.6) }}>
            Window ends
          </Typography>
          <Box
            component="output"
            aria-live="polite"
            sx={{
              display: "block",
              fontFamily: tokens.fontBody,
              fontSize: "1rem",
              fontWeight: 700,
              color: tokens.green,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {fmtLong(windowEnd)}
          </Box>
        </Box>
        <Box
          component="button"
          type="button"
          aria-label="One day later"
          onClick={() => setWindowEndIndex(windowEndIndex + 1)}
          disabled={windowEndIndex >= totalDays}
          sx={STEP_BUTTON_SX}
        >
          <ChevronRightIcon />
        </Box>
        <Box
          component="button"
          type="button"
          onClick={() => setWindowEnd(today)}
          disabled={!canJumpToToday}
          sx={{
            ...STEP_BUTTON_SX,
            width: "auto",
            px: "12px",
            fontFamily: tokens.fontBody,
            fontSize: "0.8rem",
            fontWeight: 600,
          }}
        >
          Today
        </Box>
      </Box>
      <Box
        component="input"
        type="range"
        min={0}
        max={totalDays}
        step={1}
        value={windowEndIndex}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setWindowEndIndex(Number(e.target.value))}
        aria-label="Window end date"
        aria-valuetext={fmtLong(windowEnd)}
        sx={{
          display: "block",
          width: "100%",
          height: "36px",
          m: "4px 0 0",
          accentColor: tokens.green,
        }}
      />
    </Box>
  );

  return (
    <FullScreenSlider open={open} onClose={onClose} title="Rolling window" footer={scrubber} footerSx={CONTROL_BAR_SX}>
      {/* ── Controls ─────────────────────────────────────────────────────── */}
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          py: "16px",
          bgcolor: tokens.white,
          borderBottom: `1px solid ${tokens.border}`,
        }}
      >
        {destinations.length > 0 && (
          <ChipRow label="Destinations">
            {destinations.map((d) => {
              const isActive = regionColors.has(d.region);
              const full = !isActive && active.length >= MAX_ACTIVE;
              return (
                <Chip
                  key={d.region}
                  checked={isActive}
                  disabled={full}
                  onToggle={() => toggleRegion(d.region)}
                  color={regionColors.get(d.region) ?? tokens.navy}
                  label={VISA_REGION_LABELS[d.region]}
                  detail={String(d.tripCount)}
                />
              );
            })}
          </ChipRow>
        )}

        {travelers.length > 1 && (
          <ChipRow label="Travelers">
            {travelers.map((t) => (
              <Chip
                key={t.id}
                checked={!hiddenTravelerIds.includes(t.id)}
                onToggle={() => toggleTraveler(t.id)}
                color={tokens.navy}
                label={t.name}
              />
            ))}
          </ChipRow>
        )}

        <Box sx={{ px: "16px" }}>
          <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", mb: "8px" }}>
            <Typography sx={SECTION_HEADING_SX}>Date range</Typography>
            <Box
              component="button"
              type="button"
              onClick={fitToAllTrips}
              disabled={!isCustomBounds}
              sx={TEXT_ONLY_BUTTON_SX}
            >
              Fit to all trips
            </Box>
          </Box>
          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <Box sx={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Box role="group" aria-label="From" sx={{ flex: 1, minWidth: 0 }}>
                <DatePicker
                  format={DATE_FORMAT}
                  value={parseDate(bounds.start)}
                  maxDate={addDays(parseDate(bounds.end), -MIN_RANGE_DAYS)}
                  onChange={(d) => setBound("start", d)}
                  slotProps={{ textField: { size: "small", sx: DATE_FIELD_SX } }}
                />
              </Box>
              <Box component="span" aria-hidden="true" sx={{ color: tokens.textSoft }}>
                –
              </Box>
              <Box role="group" aria-label="To" sx={{ flex: 1, minWidth: 0 }}>
                <DatePicker
                  format={DATE_FORMAT}
                  value={parseDate(bounds.end)}
                  minDate={addDays(parseDate(bounds.start), MIN_RANGE_DAYS)}
                  onChange={(d) => setBound("end", d)}
                  slotProps={{ textField: { size: "small", sx: DATE_FIELD_SX } }}
                />
              </Box>
            </Box>
          </LocalizationProvider>
          {(outsideCount > 0 || hiddenTripCount > 0) && (
            <Typography sx={{ ...NOTE_SX, mt: "8px" }}>
              {outsideCount > 0 && (
                <>
                  {plural(outsideCount, "trip", "trips")} {outsideCount === 1 ? "is" : "are"} outside
                  this range.{" "}
                  <Box
                    component="button"
                    type="button"
                    onClick={fitToAllTrips}
                    sx={{ ...TEXT_ONLY_BUTTON_SX, fontSize: "inherit", textDecoration: "underline" }}
                  >
                    Include all
                  </Box>
                </>
              )}
              {outsideCount > 0 && hiddenTripCount > 0 && " "}
              {hiddenTripCount > 0 &&
                `${plural(hiddenTripCount, "trip belongs", "trips belong")} to hidden travelers.`}
            </Typography>
          )}
        </Box>
      </Box>

      {/* ── Timeline and traveler cards ──────────────────────────────────── */}
      <Box sx={{ display: "flex", flexDirection: "column", gap: "12px", p: "12px 12px 24px" }}>
        {emptyMessage ? (
          <Box sx={{ ...CARD_SX, p: "32px 20px", textAlign: "center" }}>
            <Typography sx={{ fontFamily: tokens.fontBody, fontSize: "0.88rem", color: tokens.textSoft }}>
              {emptyMessage}
            </Typography>
          </Box>
        ) : (
          <>
            <Box component="figure" sx={{ ...CARD_SX, m: 0, p: "14px 12px 10px", borderRadius: "14px" }}>
              <Box component="figcaption" sx={{ px: "4px", mb: "4px" }}>
                <Typography sx={{ fontFamily: tokens.fontBody, fontSize: "0.78rem", fontWeight: 650, color: tokens.navy }}>
                  {fmtLong(bounds.start)} – {fmtLong(bounds.end)}
                </Typography>
                <Typography sx={{ ...NOTE_SX, mt: "2px" }}>
                  {hint ?? "Tap or drag sideways on the timeline to move the date."}
                </Typography>
              </Box>
              <RollingWindowChart
                compact
                timelines={timelines}
                regionColors={regionColors}
                rollingRegions={rollingRegions}
                bounds={bounds}
                windowEnd={windowEnd}
                today={today}
                onWindowEndChange={setWindowEnd}
              />
            </Box>

            {active.length > 0 &&
              timelines.map((timeline) => (
                <TravelerCard
                  key={timeline.travelerId}
                  compact
                  timeline={timeline}
                  regionColors={regionColors}
                  bounds={bounds}
                  windowEnd={windowEnd}
                />
              ))}
          </>
        )}
      </Box>
    </FullScreenSlider>
  );
}
