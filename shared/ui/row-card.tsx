import { View, StyleSheet, type ViewStyle } from "react-native";
import { Colors } from "@/shared/constants/colors";

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
};

// Standalone white card wrapping a single list row (Products, Collections,
// Bundles, Reviews, Notifications). One place to change radius/border/gap
// for every list that uses this pattern.
export function RowCard({ children, style }: Props) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderFaint,
    overflow: "hidden",
  },
});
