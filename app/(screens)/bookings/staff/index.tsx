import { View, StyleSheet } from "react-native";
import { ResourcesScreen } from "@/features/booking/resources/ui/resources-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { Colors } from "@/shared/constants/colors";

export default function BookingStaffPage() {
  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.resources.read"]} name="Staff">
        <View style={styles.container}>
          <ResourcesScreen />
        </View>
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
