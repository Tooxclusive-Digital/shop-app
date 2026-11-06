import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Card } from "@/shared/ui/card";
import { Colors } from "@/shared/constants/colors";
import { useGetNotifications } from "../hooks/use-notifications";
import { NOTIFICATION_ICONS, NOTIFICATION_COLORS } from "../types/notification.type";

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);

  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

export function LatestNotificationCard() {
  const { data } = useGetNotifications({ limit: 1 });
  const latest = data?.[0];

  if (!latest) return null;

  const icon = NOTIFICATION_ICONS[latest.type] ?? "bell";
  const color = NOTIFICATION_COLORS[latest.type] ?? Colors.primary;

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        <Pressable onPress={() => router.push("/(screens)/notifications" as any)}>
          <Text style={styles.viewAll}>View all</Text>
        </Pressable>
      </View>

      <Pressable
        style={({ pressed }) => [pressed && styles.pressed]}
        onPress={() => router.push("/(screens)/notifications" as any)}
      >
        <Card style={styles.card}>
          <View style={[styles.iconBadge, { backgroundColor: `${color}1a` }]}>
            <Feather name={icon as any} size={16} color={color} />
          </View>
          <View style={styles.content}>
            <Text style={styles.notifTitle} numberOfLines={1}>
              {latest.title}
            </Text>
            {!!latest.body && (
              <Text style={styles.notifBody} numberOfLines={1}>
                {latest.body}
              </Text>
            )}
          </View>
          <Text style={styles.time}>{timeAgo(latest.createdAt)}</Text>
        </Card>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.foregroundMuted,
  },
  viewAll: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.primary,
  },
  pressed: { opacity: 0.7 },
  card: {
    marginHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { flex: 1, minWidth: 0 },
  notifTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  notifBody: {
    fontSize: 11,
    color: Colors.foregroundMuted,
    marginTop: 1,
  },
  time: {
    fontSize: 10,
    color: Colors.placeholder,
  },
});
