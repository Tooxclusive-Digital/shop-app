import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useOrderCountsForTabs } from "@/features/orders/hooks/use-order-counts";
import { ZuriFab } from "@/features/zuri/ui/zuri-fab";
import { useIsTablet } from "@/shared/hooks/use-is-tablet";
import {
  usePlanFeature,
  useBookingsEnabled,
} from "@/features/subscriptions/hooks/use-plan-feature";

function TabBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 99 ? "99+" : count}</Text>
    </View>
  );
}

const BASE_TAB_CONFIG = [
  { name: "index", icon: "grid", iconOutline: "grid" },
  { name: "orders", icon: "shopping-cart", iconOutline: "shopping-cart" },
  { name: "products", icon: "box", iconOutline: "box" },
  { name: "customers", icon: "users", iconOutline: "users" },
  { name: "analytics", icon: "bar-chart", iconOutline: "bar-chart" },
];

// Andrea is the only theme with a booking flow — on stores using it (and
// with the "bookings" plan feature unlocked), Calendar takes the Customers
// slot in the tab bar rather than growing the bar to 6 icons (it's a fixed
// floating dock sized for 5). Customers is still reachable via the drawer
// instead of disappearing — see features/drawer/ui/drawer-content.tsx.
function buildTabConfig(showCalendar: boolean) {
  if (!showCalendar) return BASE_TAB_CONFIG;
  return BASE_TAB_CONFIG.map((t) =>
    t.name === "customers"
      ? { name: "calendar", icon: "calendar", iconOutline: "calendar" }
      : t,
  );
}

function FloatingTabBar({
  state,
  descriptors,
  navigation,
  orderBadge,
  tabConfig,
}: {
  state: any;
  descriptors: any;
  navigation: any;
  orderBadge: number;
  tabConfig: typeof BASE_TAB_CONFIG;
}) {
  const isTablet = useIsTablet();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.tabBarWrapper,
        { paddingBottom: insets.bottom > 0 ? insets.bottom : 16 },
      ]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.tabBarContainer,
          isTablet && styles.tabBarContainerTablet,
        ]}
      >
        {/* White background */}
        <View style={StyleSheet.absoluteFill} />
        <View style={styles.tabBarInner}>
          {state.routes
            .filter((route: any) =>
              tabConfig.some((t) => t.name === route.name),
            )
            .map((route: any) => {
              const index = state.routes.indexOf(route);
              const cfg = tabConfig.find((t) => t.name === route.name);
              const isFocused = state.index === index;

              const onPress = () => {
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!isFocused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              };

              const iconName = isFocused
                ? (cfg?.icon as any)
                : (cfg?.iconOutline as any);

              return (
                <TouchableOpacity
                  key={route.key}
                  style={styles.tabItem}
                  onPress={onPress}
                  activeOpacity={0.8}
                >
                  {/* Active = black pill, inactive = nothing */}
                  {isFocused && <View style={styles.activePill} />}

                  <View style={styles.tabIconWrapper}>
                    <Feather
                      name={iconName}
                      size={(cfg as any)?.size ?? 21}
                      color={isFocused ? "#ffffff" : Colors.foregroundMuted}
                    />
                    {route.name === "orders" && orderBadge > 0 && (
                      <TabBadge count={orderBadge} />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
        </View>
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { activeStoreId } = useStoreScope();
  const orderCounts = useOrderCountsForTabs(activeStoreId);
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 52 + 12 + (insets.bottom > 0 ? insets.bottom : 16) + 8;

  const { hasAccess: hasBookings } = usePlanFeature("bookings");
  const { bookingsEnabled } = useBookingsEnabled();
  const showCalendar = hasBookings && bookingsEnabled;
  const tabConfig = buildTabConfig(showCalendar);

  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props: any) => (
          <FloatingTabBar
            {...props}
            orderBadge={orderCounts.draft ?? 0}
            tabConfig={tabConfig}
          />
        )}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="orders" options={{ title: "Orders" }} />
        <Tabs.Screen name="products" options={{ title: "Products" }} />
        <Tabs.Screen
          name="customers"
          options={{ title: "Customers", href: showCalendar ? null : undefined }}
        />
        <Tabs.Screen
          name="calendar"
          options={{ title: "Calendar", href: showCalendar ? undefined : null }}
        />
        <Tabs.Screen name="analytics" options={{ title: "Analytics" }} />
        <Tabs.Screen name="invoices" options={{ href: null }} />
      </Tabs>
      <ZuriFab bottom={TAB_BAR_HEIGHT + 16} />
    </>
  );
}

const styles = StyleSheet.create({
  tabBarWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  tabBarContainer: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 40,
    overflow: "hidden",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.07)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 16,
  },
  // A little more breathing room for the dock on tablets.
  tabBarContainerTablet: {
    maxWidth: 480,
  },
  tabBarInner: {
    flexDirection: "row",
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    // Tracks the smaller glyph so the active pill doesn't look oversized
    // around it.
    height: 46,
    borderRadius: 32,
    overflow: "hidden",
  },
  activePill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.primary,
    borderRadius: 32,
    margin: 2,
  },
  tabIconWrapper: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  badgeText: {
    fontSize: 9,
    fontWeight: "600",
    color: "#fff",
  },
});
