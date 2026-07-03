import { View, StyleSheet } from "react-native";
import { PickupLocationsScreen } from "@/features/shipping/pickup/ui/pickup-locations-screen";
import { Colors } from "@/shared/constants/colors";

export default function PickupLocationsPage() {
  return (
    <View style={styles.container}>
      <PickupLocationsScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
