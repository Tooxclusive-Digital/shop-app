import { View, StyleSheet } from "react-native";
import { OrdersScreen } from "@/features/orders/ui/orders-screen";
import { Colors } from "@/shared/constants/colors";
import { Header } from "@/shared/ui/header";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useIsTablet } from "@/shared/hooks/use-is-tablet";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

export default function OrdersTab() {
  const isTablet = useIsTablet();

  return (
    <View style={styles.container}>
      {/* iPad: persistent store switcher + bell + avatar above every tab */}
      {isTablet && (
        <>
          <HeaderWash />
          <Header transparent />
        </>
      )}
      <PermissionScreenGate anyOf={["orders.read"]} name="Orders">
        <OrdersScreen />
      </PermissionScreenGate>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
