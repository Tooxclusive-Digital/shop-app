import { View, StyleSheet } from "react-native";
import { OrdersScreen } from "@/features/orders/ui/orders-screen";
import { Colors } from "@/shared/constants/colors";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

// The shared tab Header (hamburger/search/bell) is Home-only — OrdersScreen
// already renders its own header (via ListScreenHeader, with its own menu
// button), so adding it here just duplicated it on iPad (two stacked
// headers).
export default function OrdersTab() {
  return (
    <View style={styles.container}>
      <PermissionScreenGate anyOf={["orders.read"]} name="Orders">
        <OrdersScreen />
      </PermissionScreenGate>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
