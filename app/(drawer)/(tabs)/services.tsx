import { View, StyleSheet } from "react-native";
import { ServicesScreen } from "@/features/booking/services/ui/services-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { Colors } from "@/shared/constants/colors";

// Gated at the tab level too (see (tabs)/_layout.tsx — the tab itself only
// shows for stores with bookings enabled), but screen-level gates stay as a
// safety net for direct navigation and deep links.
//
// The same screen is still reachable at (screens)/bookings/services for
// merchants who don't get the tab.
export default function ServicesTab() {
  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.services.read"]} name="Services">
        <View style={styles.container}>
          <ServicesScreen />
        </View>
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
