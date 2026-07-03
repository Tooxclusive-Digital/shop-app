import { View, StyleSheet } from "react-native";
import { ThemeSettingsScreen } from "@/features/storefront/ui/theme-settings-screen";
import { Colors } from "@/shared/constants/colors";

export default function ThemeSettingsPage() {
  return (
    <View style={styles.container}>
      <ThemeSettingsScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
