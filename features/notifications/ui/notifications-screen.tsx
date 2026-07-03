import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCallback, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Colors } from "@/shared/constants/colors";
import { ScreenHeader } from "@/shared/ui/screen-header";
import {
  useGetNotifications,
  useMarkAsRead,
  useMarkAllAsRead,
} from "../hooks/use-notifications";
import {
  NOTIFICATION_COLORS,
  NOTIFICATION_ICONS,
  type Notification,
} from "../types/notification.type";
import { SkeletonList, SkeletonListRow } from "@/shared/ui/skeleton";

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

function NotificationRow({
  notification,
  onPress,
}: {
  notification: Notification;
  onPress: () => void;
}) {
  const isUnread = !notification.readAt;
  const icon = NOTIFICATION_ICONS[notification.type] ?? "notifications-outline";
  const color = NOTIFICATION_COLORS[notification.type] ?? Colors.primary;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        isUnread && styles.rowUnread,
        pressed && styles.rowPressed,
      ]}
      onPress={onPress}
    >
      {/* Icon */}
      <View style={[styles.iconWrap, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon as any} size={22} color={color} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, isUnread && styles.titleUnread]}
            numberOfLines={1}
          >
            {notification.title}
          </Text>
          <Text style={styles.time}>{timeAgo(notification.createdAt)}</Text>
        </View>
        {notification.body ? (
          <Text style={styles.body} numberOfLines={2}>
            {notification.body}
          </Text>
        ) : null}
      </View>

      {/* Unread dot */}
      {isUnread && <View style={styles.unreadDot} />}
    </Pressable>
  );
}

export function NotificationsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const {
    data: notifications = [],
    isLoading,
    refetch,
  } = useGetNotifications({ limit: 50 });
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handlePress = (notification: Notification) => {
    // Mark as read
    if (!notification.readAt) {
      markAsRead.mutate(notification.id);
    }

    // Navigate based on type + data
    const data = notification.data ?? {};
    switch (notification.type) {
      case "new_order":
      case "payment_received":
      case "order_cancelled":
      case "order_fulfilled":
      case "dispatch_requested":
        if (data.orderId) {
          router.push(`/(screens)/orders/${data.orderId}` as any);
        }
        break;
      case "new_quote":
        if (data.quoteId) {
          router.push(`/(screens)/quotes/${data.quoteId}` as any);
        }
        break;
      case "low_stock":
        router.push("/(screens)/inventory" as any);
        break;
    }
  };

  const handleMarkAllRead = () => {
    markAllAsRead.mutate();
  };

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const renderItem = useCallback(
    ({ item }: { item: Notification }) => (
      <NotificationRow notification={item} onPress={() => handlePress(item)} />
    ),
    [markAsRead],
  );

  const renderSeparator = useCallback(
    () => <View style={styles.separator} />,
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader
        title="Notifications"
        right={
          unreadCount > 0 ? (
            <Pressable
              onPress={handleMarkAllRead}
              disabled={markAllAsRead.isPending}
              style={({ pressed }) => [
                styles.markAllBtn,
                pressed && { opacity: 0.7 },
              ]}
            >
              {markAllAsRead.isPending ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Text style={styles.markAllText}>Mark all read</Text>
              )}
            </Pressable>
          ) : undefined
        }
      />

      {isLoading ? (
        <SkeletonList
          count={8}
          RowComponent={() => <SkeletonListRow lines={2} hasAvatar />}
        />
      ) : notifications.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons
            name="notifications-off-outline"
            size={56}
            color={Colors.border}
          />
          <Text style={styles.emptyTitle}>No notifications yet</Text>
          <Text style={styles.emptySub}>
            You'll see order updates, payments and dispatch alerts here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ItemSeparatorComponent={renderSeparator}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  listContent: { paddingBottom: 40 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.card,
    gap: 12,
  },
  rowUnread: { backgroundColor: Colors.primaryLight },
  rowPressed: { opacity: 0.8 },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  content: { flex: 1, gap: 3 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
    flex: 1,
  },
  titleUnread: { fontWeight: "700" },
  time: { fontSize: 11, color: Colors.placeholder, flexShrink: 0 },
  body: {
    fontSize: 12,
    color: Colors.placeholder,
    lineHeight: 17,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    flexShrink: 0,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.foreground,
  },
  emptySub: {
    fontSize: 13,
    color: Colors.placeholder,
    textAlign: "center",
    lineHeight: 19,
  },
  markAllBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  markAllText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primary,
  },
});
