import Dialog from "@mui/material/Dialog";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import { alpha } from "@mui/material/styles";
import CloseIcon from "@mui/icons-material/Close";
import CheckIcon from "@mui/icons-material/Check";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { tokens } from "@/styles/theme";
import { VISA_REGION_LABELS } from "@/types";
import { addDays, parseDate } from "@/features/calculator/utils/dates";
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
 * Desktop "Rolling Window" explorer: the blog's interactive 90/180
 * explainer, applied to the user's own travelers and trips. Set the date
 * range, pick up to four rolling-window destinations in it and the
 * travelers to show, then slide the window end date to see which days count.
 * Narrow screens get RollingWindowMobile instead; both read the same state
 * (useRollingWindowExplorer).
 */

interface RollingWindowModalProps {
  open: boolean;
  onClose: () => void;
  explorer: RollingWindowExplorerState;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const SIDEBAR_HEADING_SX = {
  fontFamily: tokens.fontBody,
  fontSize: "0.7rem",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: tokens.textSoft,
  mb: "8px",
} as const;

const NOTE_SX = {
  fontFamily: tokens.fontBody,
  fontSize: "0.72rem",
  lineHeight: 1.5,
  color: tokens.textSoft,
  px: "10px",
  mt: "8px",
} as const;

const DATE_FIELD_SX = {
  width: "100%",
  "& .MuiPickersInputBase-root, & .MuiOutlinedInput-root": {
    fontFamily: tokens.fontBody,
    fontSize: "0.75rem",
    bgcolor: tokens.white,
    borderRadius: "8px",
    pl: "9px",
    pr: "4px",
  },
  "& .MuiPickersSectionList-root, & .MuiOutlinedInput-input": { py: "7px" },
  "& .MuiInputAdornment-root": { ml: "2px" },
  "& .MuiPickersOutlinedInput-notchedOutline, & fieldset": { borderColor: tokens.border },
  "& .MuiIconButton-root": { p: "3px", mr: 0 },
  "& .MuiSvgIcon-root": { fontSize: "1rem" },
} as const;

const TEXT_BUTTON_SX = {
  border: `1px solid ${tokens.border}`,
  borderRadius: "7px",
  bgcolor: tokens.white,
  color: tokens.navy,
  fontFamily: tokens.fontBody,
  fontSize: "0.75rem",
  fontWeight: 600,
  px: "10px",
  py: "5px",
  cursor: "pointer",
  "&:hover:not(:disabled)": { bgcolor: tokens.mist },
  "&:disabled": { color: tokens.textGhost, cursor: "default" },
} as const;

const TEXT_ONLY_BUTTON_SX = {
  p: 0,
  border: "none",
  bgcolor: "transparent",
  color: tokens.greenText,
  fontFamily: tokens.fontBody,
  fontSize: "0.72rem",
  fontWeight: 600,
  cursor: "pointer",
  "&:hover:not(:disabled)": { textDecoration: "underline" },
  "&:disabled": { color: tokens.textGhost, cursor: "default" },
} as const;

const LINK_BUTTON_SX = {
  p: 0,
  border: "none",
  bgcolor: "transparent",
  color: tokens.greenText,
  fontFamily: tokens.fontBody,
  fontSize: "inherit",
  fontWeight: 600,
  textDecoration: "underline",
  cursor: "pointer",
} as const;

// ─── Sidebar toggle row ───────────────────────────────────────────────────────

function ToggleRow({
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
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={onToggle}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        width: "100%",
        textAlign: "left",
        px: "10px",
        py: "7px",
        border: "1px solid",
        borderColor: checked ? alpha(color, 0.45) : "transparent",
        borderRadius: "9px",
        bgcolor: checked ? alpha(color, 0.07) : "transparent",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.5 : 1,
        transition: "background 0.15s, border-color 0.15s",
        "&:hover:not(:disabled)": { bgcolor: alpha(color, checked ? 0.11 : 0.05) },
      }}
    >
      <Box
        sx={{
          width: 16,
          height: 16,
          flexShrink: 0,
          borderRadius: "4px",
          border: `1.5px solid ${checked ? color : tokens.textGhost}`,
          bgcolor: checked ? color : "transparent",
          color: tokens.white,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {checked && <CheckIcon sx={{ fontSize: "0.75rem" }} />}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          noWrap
          sx={{ fontFamily: tokens.fontBody, fontSize: "0.82rem", fontWeight: 600, color: tokens.text }}
        >
          {label}
        </Typography>
        {detail && (
          <Typography
            noWrap
            sx={{ fontFamily: tokens.fontBody, fontSize: "0.7rem", color: tokens.textSoft }}
          >
            {detail}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function RollingWindowModal({ open, onClose, explorer }: RollingWindowModalProps) {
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

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      aria-labelledby="rolling-window-title"
      slotProps={{
        paper: {
          sx: {
            width: "min(1480px, calc(100vw - 48px))",
            height: "calc(100vh - 48px)",
            maxHeight: "none",
            m: 0,
            borderRadius: "20px",
            bgcolor: tokens.offWhite,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          },
        },
      }}
    >
      {/* ── Header: one slim line ────────────────────────────────────────── */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          pl: "24px",
          pr: "12px",
          py: "8px",
          bgcolor: tokens.white,
          borderBottom: `1px solid ${tokens.border}`,
          flexShrink: 0,
        }}
      >
        <Typography
          id="rolling-window-title"
          component="h2"
          sx={{ flex: 1, fontFamily: tokens.fontDisplay, fontSize: "1.05rem", color: tokens.navy, whiteSpace: "nowrap" }}
        >
          Rolling window explorer
        </Typography>
        <IconButton onClick={onClose} aria-label="Close" size="small" sx={{ color: tokens.textSoft }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Box sx={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* ── Sidebar ─────────────────────────────────────────────────────── */}
        <Box
          component="aside"
          sx={{
            width: 270,
            flexShrink: 0,
            overflowY: "scroll",
            p: "20px 16px",
            bgcolor: tokens.white,
            borderRight: `1px solid ${tokens.border}`,
            display: "flex",
            flexDirection: "column",
            gap: "24px",
          }}
        >
          <Box>
            <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "8px" }}>
              <Typography sx={SIDEBAR_HEADING_SX}>Date range</Typography>
              <Box
                component="button"
                onClick={fitToAllTrips}
                disabled={!isCustomBounds}
                sx={TEXT_ONLY_BUTTON_SX}
              >
                Fit to all trips
              </Box>
            </Box>
            <LocalizationProvider dateAdapter={AdapterDateFns}>
              <Box sx={{ display: "flex", alignItems: "center", gap: "6px", px: "2px" }}>
                <Box role="group" aria-label="From" sx={{ flex: 1, minWidth: 0 }}>
                  <DatePicker
                    format={DATE_FORMAT}
                    value={parseDate(bounds.start)}
                    maxDate={addDays(parseDate(bounds.end), -MIN_RANGE_DAYS)}
                    onChange={(d) => setBound("start", d)}
                    slotProps={{ textField: { size: "small", sx: DATE_FIELD_SX } }}
                  />
                </Box>
                <Box component="span" aria-hidden="true" sx={{ color: tokens.textSoft, fontSize: "0.75rem" }}>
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
          </Box>

          <Box role="group" aria-label="Destinations">
            <Typography sx={SIDEBAR_HEADING_SX}>Destinations</Typography>
            {destinations.length === 0 && (
              <Typography sx={{ ...NOTE_SX, mt: 0 }}>No rolling-window trips in this date range</Typography>
            )}
            {destinations.map((d) => {
              const isActive = regionColors.has(d.region);
              const full = !isActive && active.length >= MAX_ACTIVE;
              return (
                <ToggleRow
                  key={d.region}
                  checked={isActive}
                  disabled={full}
                  onToggle={() => toggleRegion(d.region)}
                  color={regionColors.get(d.region) ?? tokens.navy}
                  label={VISA_REGION_LABELS[d.region]}
                  detail={full ? `Up to ${MAX_ACTIVE} at a time` : plural(d.tripCount, "trip", "trips")}
                />
              );
            })}
            {(outsideCount > 0 || hiddenTripCount > 0) && (
              <Typography sx={NOTE_SX}>
                {outsideCount > 0 && (
                  <>
                    {plural(outsideCount, "trip", "trips")} in your history{" "}
                    {outsideCount === 1 ? "is" : "are"} outside this date range.{" "}
                    <Box component="button" onClick={fitToAllTrips} sx={LINK_BUTTON_SX}>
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

          <Box role="group" aria-label="Travelers">
            <Typography sx={SIDEBAR_HEADING_SX}>Travelers</Typography>
            {travelers.map((t) => (
              <ToggleRow
                key={t.id}
                checked={!hiddenTravelerIds.includes(t.id)}
                onToggle={() => toggleTraveler(t.id)}
                color={tokens.navy}
                label={t.name}
              />
            ))}
          </Box>
        </Box>

        {/* ── Main ────────────────────────────────────────────────────────── */}
        <Box sx={{ flex: 1, minWidth: 0, overflowY: "scroll", p: "24px 28px 32px" }}>
          {emptyMessage ? (
            <Box sx={{ ...CARD_SX, textAlign: "center", py: "48px" }}>
              <Typography sx={{ fontFamily: tokens.fontBody, fontSize: "0.9rem", color: tokens.textSoft }}>
                {emptyMessage}
              </Typography>
            </Box>
          ) : (
            <>
              {/* Timeline */}
              <Box component="figure" sx={{ ...CARD_SX, m: 0 }}>
                <Box
                  component="figcaption"
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px 16px",
                    mb: "6px",
                  }}
                >
                  <Typography sx={{ fontFamily: tokens.fontBody, fontSize: "0.78rem", fontWeight: 650, color: tokens.navy }}>
                    {fmtLong(bounds.start)} – {fmtLong(bounds.end)}
                  </Typography>
                  {hint && (
                    <Typography sx={{ fontFamily: tokens.fontBody, fontSize: "0.75rem", color: tokens.textSoft }}>
                      {hint}
                    </Typography>
                  )}
                </Box>
                <RollingWindowChart
                  timelines={timelines}
                  regionColors={regionColors}
                  rollingRegions={rollingRegions}
                  bounds={bounds}
                  windowEnd={windowEnd}
                  today={today}
                  onWindowEndChange={setWindowEnd}
                />

                {/* Slider */}
                <Box component="label" sx={{ display: "block", mt: "14px" }}>
                  <Box
                    component="span"
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      fontFamily: tokens.fontBody,
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      color: tokens.navy,
                    }}
                  >
                    <span>Move the date (or drag on the timeline)</span>
                    <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <Box
                        component="button"
                        type="button"
                        onClick={() => setWindowEnd(today)}
                        disabled={!canJumpToToday}
                        sx={TEXT_BUTTON_SX}
                      >
                        Today
                      </Box>
                      <Box component="output" sx={{ color: tokens.greenText, fontVariantNumeric: "tabular-nums" }}>
                        {fmtLong(windowEnd)}
                      </Box>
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
                      height: "32px",
                      m: "2px 0 0",
                      accentColor: tokens.greenText,
                      cursor: "ew-resize",
                    }}
                  />
                </Box>
              </Box>

              {/* One card per traveler: their standing, then their trips */}
              {active.length > 0 && (
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(440px, 1fr))",
                    gap: "14px",
                    mt: "18px",
                  }}
                >
                  {timelines.map((timeline) => (
                    <TravelerCard
                      key={timeline.travelerId}
                      timeline={timeline}
                      regionColors={regionColors}
                      bounds={bounds}
                      windowEnd={windowEnd}
                    />
                  ))}
                </Box>
              )}
            </>
          )}
        </Box>
      </Box>
    </Dialog>
  );
}
