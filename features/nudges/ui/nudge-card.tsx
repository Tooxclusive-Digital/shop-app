import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import type { Nudge, NudgeType } from "../types/nudge.type";

const ICON_BY_TYPE: Record<NudgeType, keyof typeof Feather.glyphMap> = {
  abandoned_cart_value: "shopping-cart",
  low_stock_top_seller: "alert-triangle",
  dispatch_backlog: "truck",
  invoice_overdue: "file-text",
};

const COLORS_BY_SEVERITY: Record<
  Nudge["severity"],
  { bg: string; fg: string }
> = {
  info: { bg: Colors.primaryMuted, fg: Colors.primary },
  warning: { bg: Colors.warningLight, fg: Colors.warning },
  critical: { bg: Colors.errorLight, fg: Colors.error },
};

const ROUTE_BY_TYPE: Record<NudgeType, string> = {
  abandoned_cart_value: "/(screens)/abandoned-carts",
  low_stock_top_seller: "/(screens)/inventory",
  dispatch_backlog: "/(drawer)/(tabs)/orders",
  invoice_overdue: "/(screens)/invoices",
};

type NudgeCardProps = {
  nudge: Nudge;
  onDismiss: (nudgeId: string) => void;
  bordered?: boolean;
};

export function NudgeCard({ nudge, onDismiss, bordered }: NudgeCardProps) {
  const colors = COLORS_BY_SEVERITY[nudge.severity];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        bordered && styles.rowBorder,
        pressed && styles.pressed,
      ]}
      onPress={() => router.push(ROUTE_BY_TYPE[nudge.type] as any)}
    >
      <View style={[styles.iconBadge, { backgroundColor: colors.bg }]}>
        <Feather name={ICON_BY_TYPE[nudge.type]} size={13} color={colors.fg} />
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {nudge.title}
        </Text>
        <Text style={styles.body} numberOfLines={2}>
          {nudge.body}
        </Text>
      </View>
      <Pressable
        onPress={() => onDismiss(nudge.id)}
        hitSlop={8}
        style={styles.dismiss}
      >
        <Feather name="x" size={14} color={Colors.placeholder} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderFaint,
  },
  pressed: { opacity: 0.7 },
  iconBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  info: { flex: 1, minWidth: 0 },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  body: {
    fontSize: 11,
    color: Colors.foregroundMuted,
    marginTop: 2,
    lineHeight: 15,
  },
  dismiss: { padding: 2 },
});
