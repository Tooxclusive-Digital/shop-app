import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useOrderCountsForTabs } from "@/features/orders/hooks/use-order-counts";
import { ZuriFab } from "@/features/zuri/ui/zuri-fab";
import { useContentWidth } from "@/shared/ui/content-container";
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

// The bottom bar (app redesign, 2026-11-06): a plain bar in the page
// flow with labels, not the floating dock, which covered the last rows
// of every list. More replaces the drawer.
const BASE_TAB_CONFIG = [
  { name: "index", icon: "home", label: "Home" },
  { name: "orders", icon: "shopping-bag", label: "Orders" },
  { name: "products", icon: "box", label: "Products" },
  { name: "customers", icon: "users", label: "Customers" },
  { name: "more", icon: "grid", label: "More" },
];

// A bookings store's day is the calendar, the services it offers and the
// people it serves, so those lead. More takes the fifth slot, so Orders
// joins Products and Analytics in More (the rule that hides Stock until
// the company has a product stays there too).
const BOOKINGS_TAB_CONFIG = [
  { name: "index", icon: "home", label: "Home" },
  { name: "calendar", icon: "calendar", label: "Calendar" },
  { name: "services", icon: "scissors", label: "Services" },
  { name: "customers", icon: "users", label: "Customers" },
  { name: "more", icon: "grid", label: "More" },
];

function buildTabConfig(showBookings: boolean) {
  return showBookings ? BOOKINGS_TAB_CONFIG : BASE_TAB_CONFIG;
}

function BottomBar({
  state,
  navigation,
  orderBadge,
  tabConfig,
}: {
  state: any;
  navigation: any;
  orderBadge: number;
  tabConfig: typeof BASE_TAB_CONFIG;
}) {
  const insets = useSafeAreaInsets();
  const contentWidth = useContentWidth();

  // Home only: the assistant's button floats over Home's cards, which
  // scroll; on the list and calendar tabs it would cover rows.
  const focusedRoute = state.routes[state.index]?.name;
  const showFab = focusedRoute === "index";

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {showFab && <ZuriFab bottom={BAR_HEIGHT + Math.max(insets.bottom, 8) + 16} />}
      <View style={[styles.barInner, contentWidth]}>
        {/* Driven by tabConfig, not state.routes: the order is a product
            decision (a bookings store leads with Calendar), while
            state.routes is fixed by <Tabs.Screen> declaration order. */}
        {tabConfig
          .map((cfg) => ({
            cfg,
            route: state.routes.find((r: any) => r.name === cfg.name),
          }))
          .filter(({ route }) => !!route)
          .map(({ cfg, route }: any) => {
            const index = state.routes.indexOf(route);
            const isFocused = state.index === index;
            const color = isFocused ? Colors.primary : Colors.foregroundMuted;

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

            return (
              <TouchableOpacity
                key={route.key}
                style={styles.tabItem}
                onPress={onPress}
                activeOpacity={0.7}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={cfg.label}
              >
                <View style={styles.tabIconWrapper}>
                  <Feather name={cfg.icon as any} size={22} color={color} />
                  {route.name === "orders" && orderBadge > 0 && (
                    <TabBadge count={orderBadge} />
                  )}
                </View>
                <Text
                  style={[styles.tabLabel, { color }, isFocused && styles.tabLabelActive]}
                  numberOfLines={1}
                >
                  {cfg.label}
                </Text>
              </TouchableOpacity>
            );
          })}
      </View>
    </View>
  );
}

const BAR_HEIGHT = 56;

export default function TabLayout() {
  const { activeStoreId } = useStoreScope();
  const orderCounts = useOrderCountsForTabs(activeStoreId);

  const { hasAccess: hasBookings } = usePlanFeature("bookings");
  const { bookingsEnabled } = useBookingsEnabled();
  const isBookingsMerchant = hasBookings && bookingsEnabled;
  const tabConfig = buildTabConfig(isBookingsMerchant);

  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props: any) => (
          <BottomBar
            {...props}
            orderBadge={orderCounts.draft ?? 0}
            tabConfig={tabConfig}
          />
        )}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        {/* Still routes for a bookings store (More links to Orders and
            Products); only the bar leaves them out. */}
        <Tabs.Screen name="orders" options={{ title: "Orders" }} />
        <Tabs.Screen name="products" options={{ title: "Products" }} />
        <Tabs.Screen name="customers" options={{ title: "Customers" }} />
        <Tabs.Screen
          name="calendar"
          options={{
            title: "Calendar",
            href: isBookingsMerchant ? undefined : null,
          }}
        />
        <Tabs.Screen
          name="services"
          options={{
            title: "Services",
            href: isBookingsMerchant ? undefined : null,
          }}
        />
        {/* Analytics left the bar in the redesign: it's under More →
            Business, as a screen of its own. */}
        <Tabs.Screen name="analytics" options={{ href: null }} />
        <Tabs.Screen name="invoices" options={{ href: null }} />
        <Tabs.Screen name="more" options={{ title: "More" }} />
      </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  barInner: {
    flexDirection: "row",
    height: BAR_HEIGHT,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  tabIconWrapper: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: { fontSize: 11, fontWeight: "500" },
  tabLabelActive: { fontWeight: "600" },
  badge: {
    position: "absolute",
    top: -4,
    right: -10,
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
