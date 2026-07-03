import { View, StyleSheet } from "react-native";
import { CustomersScreen } from "@/features/customers/ui/customers-screen";
import { Colors } from "@/shared/constants/colors";

export default function CustomersTab() {
  return (
    <View style={styles.container}>
      <CustomersScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
