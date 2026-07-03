import { View, StyleSheet } from "react-native";
import { ThemesScreen } from "@/features/storefront/ui/themes-screen";
import { Colors } from "@/shared/constants/colors";

export default function ThemesPage() {
  return (
    <View style={styles.container}>
      <ThemesScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
});
