import { View, StyleSheet } from "react-native";
import { CustomersScreen } from "@/features/customers/ui/customers-screen";
import { Colors } from "@/shared/constants/colors";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

// Deep-link target for Customers when the tab bar has swapped it out for
// Calendar (Andrea theme + bookings plan feature — see (tabs)/_layout.tsx
// and features/more/data/more-sections.ts). Same screen the tab renders,
// just reachable from More instead of the dock.
export default function CustomersPage() {
  return (
    <PermissionScreenGate anyOf={["customers.read"]} name="Customers">
      <View style={styles.container}>
        <CustomersScreen variant="screen" />
      </View>
    </PermissionScreenGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
