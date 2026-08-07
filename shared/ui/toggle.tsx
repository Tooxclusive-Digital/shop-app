import { Switch, StyleSheet, type SwitchProps } from "react-native";
import { Colors } from "@/shared/constants/colors";

/**
 * App switch. Wraps RN's Switch to apply two things every call site was
 * repeating (or should have been):
 *
 *  - a scale-down, because the platform default (51x31pt on iOS) is large
 *    next to 14px row labels
 *  - the standard track colours
 *
 * Props pass straight through, so `disabled`, `thumbColor` etc. still work.
 */
export function Toggle({ style, trackColor, ...props }: SwitchProps) {
  return (
    <Switch
      trackColor={trackColor ?? { false: Colors.border, true: Colors.primary }}
      style={[styles.toggle, style]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  // Scale rather than width/height: RN's Switch ignores explicit sizing on
  // iOS, so a transform is the only thing that actually shrinks it.
  toggle: { transform: [{ scale: 0.75 }] },
});
