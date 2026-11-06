import { View, StyleSheet, ViewProps } from "react-native";

type CardProps = ViewProps & {
  children?: React.ReactNode;
  padded?: boolean;
};

// A group of content on the page. No box any more (redesign, 2026-11-06):
// no background, border, radius or shadow, and no side padding, so what's
// inside lines up with the rest of the page. Kept as a component so the
// screens that use it don't each change.
export function Card({ children, padded = true, style, ...props }: CardProps) {
  return (
    <View style={[styles.card, padded && styles.padded, style]} {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {},
  padded: { paddingVertical: 4 },
});
