import { View, StyleSheet } from "react-native";
import { ShippingOptionsScreen } from "@/features/shipping/options/ui/shipping-options-screen";
import { Colors } from "@/shared/constants/colors";

export default function ShippingOptionsPage() {
  return (
    <View style={styles.container}>
      <ShippingOptionsScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
