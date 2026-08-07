import { View, Pressable, StyleSheet, Image, Text } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { StoreSwitcher } from "@/shared/ui/store-switcher";
import { useStores } from "../hooks/use-stores";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../constants/colors";
import { useGetProfile } from "@/features/settings/profile/hooks/use-profile";
import { useGetUnreadCount } from "@/features/notifications/hooks/use-notifications";

function AvatarButton({
  avatarUrl,
  initials,
  onPress,
}: {
  avatarUrl?: string | null;
  initials: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.avatarBtn, pressed && styles.pressed]}
      hitSlop={8}
    >
      {avatarUrl ? (
        <Image source={{ uri: avatarUrl }} style={styles.avatar} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarInitials}>{initials}</Text>
        </View>
      )}
    </Pressable>
  );
}

type HeaderProps = {
  title?: string;
  transparent?: boolean;
};

export function Header({ transparent }: HeaderProps) {
  const { activeStoreId, setActiveStoreId } = useStoreScope();
  const { stores } = useStores();
  const insets = useSafeAreaInsets();
  const { data: profile } = useGetProfile();
  const { data: unreadData } = useGetUnreadCount();
  const unreadCount = unreadData?.count ?? 0;

  const initials = profile
    ? `${profile.first_name?.[0] ?? ""}${profile.last_name?.[0] ?? ""}`.toUpperCase() ||
      profile.email?.[0]?.toUpperCase() ||
      "?"
    : "?";

  // React Query cache invalidation on profile save already refetches
  // the profile — new avatar URL comes back automatically, no extra
  // cache-busting needed since the URL itself changes on each upload.
  const avatarUrl = profile?.avatar ?? null;

  return (
    <View
      style={[
        styles.header,
        { paddingTop: insets.top + 8 },
        transparent && styles.headerTransparent,
      ]}
    >
      {/* Left — store switcher */}
      <StoreSwitcher
        stores={stores}
        value={activeStoreId}
        onChange={setActiveStoreId}
      />

      {/* Right — avatar + notifications */}
      <View style={styles.right}>
        <Pressable
          onPress={() => router.push("/(screens)/notifications" as any)}
        >
          <View>
            <Feather name="bell" size={26} color={Colors.foreground} />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 99 ? "99+" : String(unreadCount)}
                </Text>
              </View>
            )}
          </View>
        </Pressable>

        <AvatarButton
          avatarUrl={avatarUrl}
          initials={initials}
          onPress={() => router.push("/(screens)/settings/profile" as any)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTransparent: {
    backgroundColor: "transparent",
    borderBottomWidth: 0,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    // Stays pinned right even when StoreSwitcher renders nothing (single
    // store) — space-between alone would pull it to the left edge.
    marginLeft: "auto",
  },
  pressed: { opacity: 0.7 },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    overflow: "hidden",
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  avatarPlaceholder: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatarInitials: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.primary,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: "600",
    color: "#fff",
  },
});
