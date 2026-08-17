import { View, StyleSheet } from "react-native";
import { CustomersScreen } from "@/features/customers/ui/customers-screen";
import { Colors } from "@/shared/constants/colors";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

// The shared tab Header (hamburger/search/bell) is Home-only — CustomersScreen
// already renders its own header (via ListScreenHeader, with its own menu
// button), so adding it here just duplicated it on iPad (two stacked
// headers).
export default function CustomersTab() {
  return (
    <View style={styles.container}>
      <PermissionScreenGate anyOf={["customers.read"]} name="Customers">
        <CustomersScreen />
      </PermissionScreenGate>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
