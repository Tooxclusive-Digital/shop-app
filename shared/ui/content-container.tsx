// shared/ui/content-container.tsx
import { StyleProp, ViewStyle } from "react-native";
import { useIsTablet } from "@/shared/hooks/use-is-tablet";

/**
 * Screen-content capping convention: chrome (header, wash, tab dock) spans
 * the full screen, but readable content is constrained to a centered column
 * on tablets so cards and rows don't stretch edge to edge.
 *
 * Not a component — a style hook, so it works for both plain Views and
 * ScrollView `contentContainerStyle` (where a wrapper View would break
 * scrolling).
 *
 *   <ScrollView contentContainerStyle={[styles.content, useContentWidth()]}>
 *
 * Screens that want the full width (e.g. the two-pane Sell screen) simply
 * don't use it.
 *
 * IMPORTANT: never apply this to a screen's root (or wrap the screen from
 * outside) when the screen renders its own HeaderWash/background — the wash
 * gets trapped inside the capped column (Yoga applies parent padding and
 * bounds to absolute children). Cap the wash's content *sibling* instead:
 *
 *   <SafeAreaView>
 *     <HeaderWash />
 *     <View style={[styles.container, useContentWidth()]}>…content…</View>
 */
export function useContentWidth(maxWidth = 720): StyleProp<ViewStyle> {
  const isTablet = useIsTablet();
  if (!isTablet) return undefined;
  return { maxWidth, width: "100%", alignSelf: "center" };
}

