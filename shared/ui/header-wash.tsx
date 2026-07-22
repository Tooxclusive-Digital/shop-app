import { StyleSheet, useWindowDimensions } from "react-native";
import Svg, { Rect, Defs, LinearGradient, Stop } from "react-native-svg";
import { Colors } from "@/shared/constants/colors";


// Soft brand-color wash behind a screen's header, fading to transparent
// as it extends down into the body — not just a strip behind the header
// itself. Sits absolutely positioned behind content — pair with a
// transparent header (or no header background) so it shows through.
// One shared height/shape used everywhere (auth screens, tab screens,
// and any (screens) route that wants it) so the effect reads the same
// across the whole app.
export function HeaderWash({ height = 320 }: { height?: number }) {
  // Live width — stays correct through rotation and iPad Split View,
  // unlike a module-load Dimensions snapshot.
  const { width } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={styles.wash} pointerEvents="none">
      <Defs>
        <LinearGradient id="headerWash" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={Colors.primaryMuted} stopOpacity={1} />
          <Stop offset="55%" stopColor={Colors.primaryMuted} stopOpacity={0.6} />
          {/* Fade to the page's own background color, not to transparent —
              so the gradient blends into whatever sits below it (e.g. an
              opaque white list row) instead of leaving a visible seam
              where the tint abruptly meets a flat white background. */}
          <Stop offset="100%" stopColor={Colors.background} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#headerWash)" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wash: { position: "absolute", top: 0, left: 0 },
});
