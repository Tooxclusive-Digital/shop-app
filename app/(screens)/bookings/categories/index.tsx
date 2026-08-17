import { View, StyleSheet } from "react-native";
import { ServiceCategoriesScreen } from "@/features/booking/service-categories/ui/service-categories-screen";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { Colors } from "@/shared/constants/colors";

export default function BookingCategoriesPage() {
  return (
    <PlanScreenGate feature="bookings" featureName="Bookings">
      <PermissionScreenGate anyOf={["bookings.services.read"]} name="Categories">
        <View style={styles.container}>
          <ServiceCategoriesScreen />
        </View>
      </PermissionScreenGate>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
