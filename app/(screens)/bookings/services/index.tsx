import { View, StyleSheet } from "react-native";
import { ServicesScreen } from "@/features/booking/services/ui/services-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { Colors } from "@/shared/constants/colors";

export default function BookingServicesPage() {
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
