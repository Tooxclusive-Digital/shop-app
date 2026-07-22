import { View, StyleSheet, ViewProps } from "react-native";
import { Colors } from "@/shared/constants/colors";

type CardProps = ViewProps & {
  children?: React.ReactNode;
  padded?: boolean;
};

// Shared surface for cards across the app. Deliberately quiet: a soft
// shadow instead of a hard hairline border does the work of separating
// the card from the page, so the border itself can stay barely visible.
export function Card({ children, padded = true, style, ...props }: CardProps) {
  return (
    <View style={[styles.card, padded && styles.padded, style]} {...props}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: "#1a1a2e",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  padded: {
    padding: 18,
  },
});
