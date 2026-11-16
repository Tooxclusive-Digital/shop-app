import {
  Pressable,
  StyleSheet,
  View,
  type SwitchProps,
  type ViewStyle,
} from "react-native";
import { Colors } from "@/shared/constants/colors";

// react-native-web's own transition style props, missing from RN's types.
const transition = {
  transitionProperty: "transform, background-color",
  transitionDuration: "150ms",
} as unknown as ViewStyle;

/**
 * The app switch on the web (the public demo), drawn like the iPhone's:
 * a white knob inside the track. react-native-web's Switch is Android's,
 * a teal knob overhanging a thin track, and its look can't be changed
 * through props. Sized as toggle.tsx's scaled-down switch (51x31 at 0.75).
 */
export function Toggle({
  value,
  onValueChange,
  disabled,
  trackColor,
  style,
  accessibilityLabel,
}: SwitchProps) {
  const on = !!value;
  const track =
    (on ? trackColor?.true : trackColor?.false) ??
    (on ? Colors.primary : Colors.border);

  return (
    <Pressable
      role="switch"
      aria-checked={on}
      aria-disabled={!!disabled}
      aria-label={accessibilityLabel}
      disabled={disabled}
      onPress={() => onValueChange?.(!on)}
      style={[
        styles.track,
        transition,
        { backgroundColor: track },
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={[styles.thumb, transition, on && styles.thumbOn]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 38,
    height: 23,
    borderRadius: 11.5,
    padding: 1.5,
    justifyContent: "center",
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#ffffff",
    boxShadow: "0 2px 6px rgba(0,0,0,0.15), 0 2px 1px rgba(0,0,0,0.06)",
  },
  thumbOn: { transform: [{ translateX: 15 }] },
  disabled: { opacity: 0.5 },
});
