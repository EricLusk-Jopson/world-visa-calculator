import type { Traveler } from "@/types";
import { RollingWindowModal } from "./RollingWindowModal";
import { RollingWindowMobile } from "./RollingWindowMobile";
import { useRollingWindowExplorer } from "./useRollingWindowExplorer";

/**
 * The rolling window explorer: a dialog with a sidebar on wide screens, a
 * full-screen frame on narrow ones. Selections live here, and this stays
 * mounted while the explorer is closed (and across a switch of layout), so
 * reopening it keeps where the user left off.
 */
export function RollingWindowExplorer({
  open,
  onClose,
  travelers,
  compact,
}: {
  open: boolean;
  onClose: () => void;
  travelers: Traveler[];
  /** Narrow screen: use the full-screen phone layout. */
  compact: boolean;
}) {
  const explorer = useRollingWindowExplorer(travelers);
  return compact ? (
    <RollingWindowMobile open={open} onClose={onClose} explorer={explorer} />
  ) : (
    <RollingWindowModal open={open} onClose={onClose} explorer={explorer} />
  );
}
