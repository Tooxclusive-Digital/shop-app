import { Tabs, useSegments } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { PlanScreenGate } from "@/features/subscriptions/ui/plan-gate";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
} from "react-native";
import { usePOSStore } from "@/shared/store/pos-store";
import { router } from "expo-router";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useState } from "react";
import {
  POSLocation,
  POSProvider,
  usePOSContext,
} from "@/shared/providers/pos-provider";

// ── Settings sheet ────────────────────────────────────────────────────────────
function POSSettingsSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { setMode } = usePOSStore();
  const { locationId, setLocationId, locations, cartCount } = usePOSContext();

  const handleSwitchToAdmin = async () => {
    Alert.alert("Switch to Admin?", "You will leave POS mode.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Switch",
        onPress: async () => {
          onClose();
          await setMode("admin");
          router.replace("/(tabs)");
        },
      },
    ]);
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.settingsBackdrop} onPress={onClose} />
      <View style={styles.settingsSheet}>
        <View style={styles.settingsHandle} />
        <View style={styles.settingsHeader}>
          <Text style={styles.settingsTitle}>POS Settings</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={Colors.placeholder} />
          </Pressable>
        </View>

        <Text style={styles.settingsLabel}>Fulfilment Location</Text>
        <View style={styles.locationGroup}>
          {locations.map((loc: POSLocation) => {
            const isSelected = locationId === loc.locationId;
            return (
              <Pressable
                key={loc.locationId}
                style={[
                  styles.locationOption,
                  isSelected && styles.locationOptionActive,
                  !isSelected && cartCount > 0 && { opacity: 0.5 },
                ]}
                onPress={() => {
                  if (!isSelected && cartCount > 0) {
                    Alert.alert(
                      "Cart not empty",
                      "Clear your cart before switching location.",
                      [{ text: "OK" }],
                    );
                    return;
                  }
                  setLocationId(loc.locationId);
                  onClose();
                }}
              >
                <View style={styles.locationRow}>
                  <View>
                    <Text
                      style={[
                        styles.locationName,
                        isSelected && styles.locationNameActive,
                      ]}
                    >
                      {loc.name}
                    </Text>
                    <Text style={styles.locationType}>{loc.type}</Text>
                  </View>
                  {isSelected ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={Colors.primary}
                    />
                  ) : cartCount > 0 ? (
                    <Ionicons
                      name="lock-closed-outline"
                      size={16}
                      color={Colors.placeholder}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <Pressable style={styles.switchAdminBtn} onPress={handleSwitchToAdmin}>
          <Ionicons
            name="swap-horizontal-outline"
            size={18}
            color={Colors.error}
          />
          <Text style={styles.switchAdminText}>Switch to Admin mode</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

// ── Header ────────────────────────────────────────────────────────────────────
function POSHeader() {
  const segments = useSegments();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { locationId, locations } = usePOSContext();

  const currentTab = segments[segments.length - 1];
  const titleMap: Record<string, string> = {
    index: "Checkout",
    today: "Today",
  };
  const title = titleMap[currentTab] ?? "POS";
  const selectedLocation = locations.find(
    (l: POSLocation) => l.locationId === locationId,
  );

  return (
    <>
      <SafeAreaView edges={["top"]} style={styles.headerSafe}>
        <View style={styles.header}>
          {/* Left — POS badge */}
          <View style={styles.headerLeft}>
            <View style={styles.posBadge}>
              <Text style={styles.posBadgeText}>POS</Text>
            </View>
          </View>

          {/* Center — location selector */}
          {selectedLocation ? (
            <Pressable
              style={styles.locationBar}
              onPress={() => setSettingsOpen(true)}
            >
              <Ionicons
                name="location-outline"
                size={13}
                color={Colors.placeholder}
              />
              <Text style={styles.locationBarText} numberOfLines={1}>
                {selectedLocation.name}
              </Text>
              <Ionicons
                name="chevron-down"
                size={13}
                color={Colors.placeholder}
              />
            </Pressable>
          ) : (
            <View style={styles.locationBar} />
          )}

          {/* Right — cog */}
          <View style={styles.headerRight}>
            <Pressable
              onPress={() => setSettingsOpen(true)}
              hitSlop={8}
              style={({ pressed }) => [
                styles.cogBtn,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Ionicons
                name="settings-outline"
                size={20}
                color={Colors.foreground}
              />
            </Pressable>
          </View>
        </View>
      </SafeAreaView>

      <POSSettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
}

// ── Floating tab bar ──────────────────────────────────────────────────────────
const POS_TAB_CONFIG = [
  { name: "index", icon: "cart", iconOutline: "cart-outline" },
  { name: "today", icon: "bar-chart", iconOutline: "bar-chart-outline" },
];

function POSFloatingTabBar({
  state,
  descriptors,
  navigation,
}: {
  state: any;
  descriptors: any;
  navigation: any;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.tabBarWrapper,
        { paddingBottom: insets.bottom > 0 ? insets.bottom : 16 },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.tabBarContainer}>
        <View style={StyleSheet.absoluteFill} />
        <View style={styles.tabBarInner}>
          {state.routes.map((route: any, index: number) => {
            const cfg = POS_TAB_CONFIG.find((t) => t.name === route.name);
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
                {isFocused && <View style={styles.activePill} />}
                <View style={styles.tabIconWrapper}>
                  <Ionicons
                    name={iconName}
                    size={22}
                    color={isFocused ? "#ffffff" : "#1a1a2e"}
                  />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

// ── Layout ────────────────────────────────────────────────────────────────────
function POSLayoutInner() {
  return (
    <View style={{ flex: 1 }}>
      <POSHeader />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: "none" },
        }}
        tabBar={(props: any) => <POSFloatingTabBar {...props} />}
      >
        <Tabs.Screen name="index" options={{ title: "Checkout" }} />
        <Tabs.Screen name="today" options={{ title: "Today" }} />
      </Tabs>
    </View>
  );
}

export default function POSLayout() {
  return (
    <PlanScreenGate feature="pos" featureName="Point of Sale">
      <POSProvider>
        <POSLayoutInner />
      </POSProvider>
    </PlanScreenGate>
  );
}

const styles = StyleSheet.create({
  headerSafe: { backgroundColor: Colors.card },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderFaint,
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  headerRight: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  locationBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    flex: 1,
  },
  locationBarText: {
    fontSize: 13,
    color: Colors.placeholder,
    fontWeight: "500",
    maxWidth: 120,
  },
  posBadge: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  posBadgeText: { fontSize: 11, fontWeight: "700", color: Colors.primary },
  headerTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: 140,
  },
  locationPillText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: "500",
  },
  cogBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsBackdrop: { flex: 1, backgroundColor: Colors.black40 },
  settingsSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 40,
  },
  settingsHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.border,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  settingsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  settingsTitle: { fontSize: 17, fontWeight: "700", color: Colors.foreground },
  settingsLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  locationGroup: { gap: 8, marginBottom: 24 },
  locationOption: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.muted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  locationOptionActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  locationName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  locationNameActive: { color: Colors.primary },
  locationType: { fontSize: 12, color: Colors.placeholder, marginTop: 2 },
  switchAdminBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.errorLight,
    backgroundColor: Colors.errorLight,
  },
  switchAdminText: { fontSize: 14, fontWeight: "600", color: Colors.error },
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
  tabBarInner: {
    flexDirection: "row",
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    borderRadius: 32,
    overflow: "hidden",
  },
  activePill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.foreground,
    borderRadius: 32,
    margin: 2,
  },
  tabIconWrapper: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
});
