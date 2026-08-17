import { View, StyleSheet } from "react-native";
import { InvoicesScreen } from "@/features/billing/invoices/ui/invoices-screen";
import { Colors } from "@/shared/constants/colors";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";

// The shared tab Header (hamburger/search/bell) is Home-only. InvoicesScreen
// uses WashHeader (a back-button header, not a drawer-root header) by
// design — it's reached via navigation, not meant to carry its own
// hamburger — so it doesn't need one here either.
export default function InvoicesTab() {
  return (
    <View style={styles.container}>
      <PermissionScreenGate anyOf={["billing.invoices.read"]} name="Invoices">
        <InvoicesScreen />
      </PermissionScreenGate>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
