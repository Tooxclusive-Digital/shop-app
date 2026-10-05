import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";

type QuickLink = {
  label: string;
  count: number;
  iconName: string;
  iconColor: string;
  onPress: () => void;
};

export function HomeQuickLinks({
  recentOrdersCount,
  ordersOnHoldCount,
  dispatchRequestsCount,
  newQuotesCount,
}: {
  recentOrdersCount: number;
  ordersOnHoldCount: number;
  dispatchRequestsCount: number;
  newQuotesCount: number;
}) {
  // One colour, carrying one meaning: brand blue when something's waiting
  // there, grey when not. Was a different hue per shortcut, which said
  // nothing a label didn't.
  const links: QuickLink[] = [
    {
      label: "Orders",
      count: recentOrdersCount,
      iconName: "list",
      iconColor: Colors.primary,
      onPress: () => router.push("/(drawer)/(tabs)/orders" as any),
    },
    {
      label: "On hold",
      count: ordersOnHoldCount,
      iconName: "pause-circle",
      iconColor: Colors.primary,
      onPress: () => router.push("/(drawer)/(tabs)/orders" as any),
    },
    {
      label: "Dispatch",
      count: dispatchRequestsCount,
      iconName: "truck",
      iconColor: Colors.primary,
      onPress: () => router.push("/(screens)/inventory/dispatches" as any),
    },
    {
      label: "Quotes",
      count: newQuotesCount,
      iconName: "file-text",
      iconColor: Colors.primary,
      onPress: () => router.push("/(screens)/quotes" as any),
    },
  ];

  return (
    <View style={styles.wrapper}>
      <Text style={styles.sectionLabel}>Quick actions</Text>
      <View style={styles.row}>
        {links.map((link) => {
          const isEmpty = link.count === 0;
          return (
            <Pressable
              key={link.label}
              style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
              onPress={link.onPress}
            >
              <View style={styles.iconWrap}>
                <View
                  style={[
                    styles.iconBadge,
                    {
                      backgroundColor: isEmpty ? Colors.borderLight : link.iconColor,
                    },
                  ]}
                >
                  <Feather
                    name={link.iconName as any}
                    size={19}
                    color={isEmpty ? Colors.placeholder : Colors.background}
                  />
                </View>
                {!isEmpty && (
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText} numberOfLines={1}>
                      {link.count > 99 ? "99+" : link.count}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.label} numberOfLines={1}>
                {link.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 20 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: Colors.foregroundMuted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 24,
  },
  pill: {
    alignItems: "center",
    gap: 7,
  },
  pressed: { opacity: 0.6 },
  iconWrap: {
    position: "relative",
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1a1a2e",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  countBadge: {
    position: "absolute",
    top: -4,
    right: -6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: Colors.foreground,
    borderWidth: 2,
    borderColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  countBadgeText: {
    fontSize: 9.5,
    fontWeight: "600",
    color: Colors.background,
  },
  label: {
    fontSize: 11.5,
    fontWeight: "500",
    color: Colors.foregroundMuted,
    textAlign: "center",
  },
});
