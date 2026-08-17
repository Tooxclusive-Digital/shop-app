import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type QuickAction = {
  label: string;
  iconName: string;
  // Feather by default; "mci" renders from MaterialCommunityIcons
  // (used for the point-of-sale icon, which Feather doesn't have).
  iconSet?: "feather" | "mci";
  bg: string;
  iconColor: string;
  onPress: () => void;
};

export function QuickActions() {
  const quotesAction: QuickAction = {
    label: "Quotes",
    iconName: "file-text",
    bg: Colors.infoLight,
    iconColor: Colors.chart2,
    onPress: () => router.push("/(screens)/quotes" as any),
  };

  const actions: QuickAction[] = [
    {
      label: "Add Product",
      iconName: "plus-circle",
      bg: Colors.primaryMuted,
      iconColor: Colors.primary,
      onPress: () => router.push("/(screens)/products/create" as any),
    },
    quotesAction,
    {
      label: "Orders",
      iconName: "list",
      bg: Colors.successLight,
      iconColor: Colors.success,
      onPress: () => router.push("/(drawer)/(tabs)/orders" as any),
    },
    {
      label: "Customers",
      iconName: "users",
      bg: Colors.warningLight,
      iconColor: Colors.warning,
      onPress: () => router.push("/(drawer)/(tabs)/customers" as any),
    },
  ];

  return (
    <View style={styles.row}>
      {actions.map((a) => (
        <Pressable
          key={a.label}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          onPress={a.onPress}
        >
          <View style={[styles.card, { backgroundColor: a.bg }]}>
            {a.iconSet === "mci" ? (
              <MaterialCommunityIcons
                name={a.iconName as any}
                size={26}
                color={a.iconColor}
              />
            ) : (
              <Feather name={a.iconName as any} size={26} color={a.iconColor} />
            )}
            <Text style={styles.label} numberOfLines={1}>
              {a.label}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    paddingHorizontal: 16,
    marginTop: 8,
    gap: 10,
  },
  action: {
    flex: 1,
  },
  pressed: { opacity: 0.7 },
  card: {
    width: "100%",
    aspectRatio: 1.12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  label: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.foreground,
    textAlign: "center",
  },
});
