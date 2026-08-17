import { View, StyleSheet } from "react-native";
import { ServiceAddonsScreen } from "@/features/booking/service-addons/ui/service-addons-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { Colors } from "@/shared/constants/colors";

export default function BookingAddonsPage() {
  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.services.read"]} name="Add-ons">
        <View style={styles.container}>
          <ServiceAddonsScreen />
        </View>
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
