import { useWindowDimensions } from "react-native";

/**
 * Single source of truth for the tablet breakpoint. Reads the live window
 * width (not a module-load snapshot), so it stays correct through
 * rotation and iPad Split View / Slide Over resizes.
 */
export const TABLET_BREAKPOINT = 768;

export function useIsTablet(): boolean {
  const { width } = useWindowDimensions();
  return width >= TABLET_BREAKPOINT;
}
