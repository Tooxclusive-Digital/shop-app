import { StyleSheet, useWindowDimensions } from "react-native";
import Svg, { Rect, Defs, LinearGradient, Stop } from "react-native-svg";
import { Colors } from "@/shared/constants/colors";

// Backdrop behind a screen's header, extending down into the body rather
// than being a strip behind the header itself. Currently flat white — it
// was a soft brand-color wash, and the shape is kept so a tint can be
// reinstated by changing the first gradient stop.
//
// Sits absolutely positioned behind content — pair with a transparent
// header (or no header background) so it shows through. One shared
// height/shape used everywhere (auth screens, tab screens, and any
// (screens) route that wants it) so it reads the same across the app.
export function HeaderWash({ height = 320 }: { height?: number }) {
  // Live width — stays correct through rotation and iPad Split View,
  // unlike a module-load Dimensions snapshot.
  const { width } = useWindowDimensions();
  return (
    <Svg width={width} height={height} style={styles.wash} pointerEvents="none">
      <Defs>
        {/* Flat white — the brand tint was dropped, so this now just matches
            the page background. Kept as a gradient definition so restoring a
            tint later is a one-line change to the first stop. */}
        <LinearGradient id="headerWash" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={Colors.background} stopOpacity={1} />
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
