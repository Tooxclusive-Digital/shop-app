import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type Props = {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
};

// Header for screens rendered over a HeaderWash: rounded white back
// button with a black chevron (not a bordered/filled ScreenHeader,
// which is opaque and would block the wash behind it).
export function WashHeader({ title, onBack, right }: Props) {
  return (
    <View style={styles.header}>
      <Pressable
        style={styles.roundBtn}
        onPress={onBack ?? (() => router.back())}
      >
        <Feather name="chevron-left" size={22} color={Colors.foreground} />
      </Pressable>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {right ?? <View style={styles.spacer} />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.foreground,
    textAlign: "center",
  },
  spacer: { width: 38, height: 38 },
});
