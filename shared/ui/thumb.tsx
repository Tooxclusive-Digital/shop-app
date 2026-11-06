import {
  View,
  Image,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Colors } from "@/shared/constants/colors";

/**
 * An item's picture in a list or row: the photo, or the same plain grey
 * square in its place when there isn't one (no icon, no border), so rows
 * line up whether or not they have a photo. The products list's
 * placeholder, used everywhere (redesign, 2026-11-06).
 */
export function Thumb({
  uri,
  size = 44,
  radius = 8,
  style,
}: {
  uri?: string | null;
  size?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        styles.box,
        { width: size, height: size, borderRadius: radius },
        style,
      ]}
    >
      {uri ? (
        <Image source={{ uri }} style={styles.img} resizeMode="cover" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: Colors.muted, overflow: "hidden", flexShrink: 0 },
  img: { width: "100%", height: "100%" },
});
