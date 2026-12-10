import { View, Pressable, StyleSheet, Text } from "react-native";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { StoreSwitcher } from "@/shared/ui/store-switcher";
import { useStores } from "../hooks/use-stores";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "../constants/colors";
import { useGetUnreadCount } from "@/features/notifications/hooks/use-notifications";
import { useContentWidth } from "@/shared/ui/content-container";
import {
  usePlanFeature,
  useBookingsEnabled,
} from "@/features/subscriptions/hooks/use-plan-feature";
import { useNavContext } from "@/features/more/hooks/use-nav-context";
import { useOneLocation } from "@/shared/hooks/use-one-location";

type HeaderProps = {
  title?: string;
  transparent?: boolean;
};

export function Header({ transparent }: HeaderProps) {
  const {
    activeStoreId,
    setActiveStoreId,
    storeLocations,
    currentLocation,
    setCurrentLocationId,
  } = useStoreScope();
  const { stores } = useStores();
  // A bookings store with no products has nothing a location changes
  // (no stock), so no "working at" in the header, as Stock is hidden in
  // More for it (more-sections' hidesStock).
  const { hasAccess: hasBookings } = usePlanFeature("bookings");
  const { bookingsEnabled } = useBookingsEnabled();
  const { data: navContext } = useNavContext();
  // Nor with one location in the whole business: its name says nothing
  // (docs/simple-by-default).
  const oneLocation = useOneLocation();
  const hidesLocation =
    oneLocation ||
    (hasBookings &&
      bookingsEnabled &&
      navContext?.capabilities.hasProducts === false);
  const insets = useSafeAreaInsets();
  const { data: unreadData } = useGetUnreadCount();
  const unreadCount = unreadData?.count ?? 0;
  const contentWidth = useContentWidth();

  return (
    <View
      style={[
        styles.header,
        { paddingTop: insets.top + 8 },
        transparent && styles.headerTransparent,
      ]}
    >
      {/* Capped row so the switcher/search/bell line up with the content
          column on tablets, instead of hugging the true screen edges. */}
      <View style={[styles.headerRow, contentWidth]}>
        {/* Left — the store (and where they're working). No hamburger:
            the More tab replaced the drawer. */}
        <View style={styles.left}>
          <StoreSwitcher
            stores={stores}
            value={activeStoreId}
            onChange={setActiveStoreId}
            // Shops only where the store has them: a warehouse there is
            // stock work, not somewhere to work at (admin #242).
            locations={
              hidesLocation
                ? []
                : storeLocations.filter((l) => l.workHere !== false)
            }
            locationId={hidesLocation ? null : (currentLocation?.id ?? null)}
            onLocationChange={setCurrentLocationId}
          />
        </View>

        {/* Right — search + notifications */}
        <View style={styles.right}>
          <Pressable
            style={styles.iconBtn}
            hitSlop={8}
            onPress={() => router.push("/(screens)/search" as any)}
          >
            <Feather name="search" size={22} color={Colors.foreground} />
          </Pressable>

          <Pressable
            style={styles.iconBtn}
            hitSlop={8}
            onPress={() => router.push("/(screens)/notifications" as any)}
          >
            <View>
              <Feather name="bell" size={22} color={Colors.foreground} />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? "99+" : String(unreadCount)}
                  </Text>
                </View>
              )}
            </View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingVertical: 12,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTransparent: {
    backgroundColor: "transparent",
    borderBottomWidth: 0,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 8,
    paddingRight: 16,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: "auto",
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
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
