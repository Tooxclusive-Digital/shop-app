import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { router } from "expo-router";
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { TabScreenHeader } from "@/shared/ui/tab-screen-header";
import { useListDispatches } from "@/features/inventory/dispatches/hooks/use-dispatches";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";

type MoreItem = {
  label: string;
  icon: string;
  iconLib?: "fa5";
  route?: string;
  comingSoon?: boolean;
  onPress?: () => void;
  destructive?: boolean;
  badge?: number;
};

type MoreSection = {
  title: string;
  items: MoreItem[];
};

function buildSections(pendingDispatchCount: number): MoreSection[] {
  return [
    {
      title: "Sales & Customers",
      items: [
        {
          label: "Abandoned Carts",
          icon: "cart-outline",
          route: "/(screens)/abandoned-carts",
        },
        {
          label: "Invoices",
          icon: "document-text-outline",
          route: "/(screens)/invoices",
        },
        { label: "Quotes", icon: "reader-outline", route: "/(screens)/quotes" },
        {
          label: "Payments Received",
          icon: "card-outline",
          route: "/(screens)/payments",
        },
        {
          label: "Loyalty Program",
          icon: "gift-outline",
          route: "/(screens)/loyalty",
        },
      ],
    },
    {
      title: "Catalog & Marketing",
      items: [
        {
          label: "Collections",
          icon: "pricetag-outline",
          route: "/(screens)/collections",
        },
        { label: "Reviews", icon: "star-outline", route: "/(screens)/reviews" },
        {
          label: "Barcodes",
          icon: "scan-outline",
          route: "/(screens)/products/barcodes",
        },
        {
          label: "Bundles",
          icon: "cube-outline",
          route: "/(screens)/products/bundles",
        },
        {
          label: "Campaigns",
          icon: "megaphone-outline",
          route: "/(screens)/campaigns",
        },
        {
          label: "Discounts",
          icon: "pricetags-outline",
          route: "/(screens)/discounts",
        },
      ],
    },
    {
      title: "Inventory & Shipping",
      items: [
        {
          label: "Stock Overview",
          icon: "layers-outline",
          route: "/(screens)/inventory",
        },
        {
          label: "Stock Movements",
          icon: "swap-vertical-outline",
          route: "/(screens)/inventory/movements",
        },
        {
          label: "Transfers",
          icon: "swap-horizontal-outline",
          route: "/(screens)/inventory/transfers",
        },
        {
          label: "Dispatches",
          icon: "truck",
          iconLib: "fa5",
          route: "/(screens)/inventory/dispatches",
          badge: pendingDispatchCount > 0 ? pendingDispatchCount : undefined,
        },
        {
          label: "Locations",
          icon: "business-outline",
          route: "/(screens)/settings/locations",
        },
        {
          label: "Shipping Options",
          icon: "truck",
          iconLib: "fa5" as const,
          route: "/(screens)/shipping/options",
        },
        {
          label: "Pickup Locations",
          icon: "location-outline",
          route: "/(screens)/shipping/pickup",
        },
      ],
    },
    {
      title: "Online Store & Content",
      items: [
        {
          label: "Themes",
          icon: "color-palette-outline",
          route: "/(screens)/online-store/themes",
        },
        {
          label: "Theme Settings",
          icon: "options-outline",
          route: "/(screens)/online-store/settings",
        },
        {
          label: "Files",
          icon: "folder-outline",
          route: "/(screens)/files",
        },
        {
          label: "Blog Posts",
          icon: "newspaper-outline",
          route: "/(screens)/blog",
        },
      ],
    },
    {
      title: "Account & Billing",
      items: [
        {
          label: "Profile",
          icon: "person-circle-outline",
          route: "/(screens)/settings/profile",
        },
        {
          label: "Business Details",
          icon: "business-outline",
          route: "/(screens)/settings/business",
        },
        {
          label: "Tax Settings",
          icon: "receipt-outline",
          route: "/(screens)/settings/tax",
        },
        {
          label: "Payment Methods",
          icon: "card-outline",
          route: "/(screens)/settings/payment-methods",
        },
        {
          label: "Billing & Credits",
          icon: "card-outline",
          route: "/(screens)/billing",
        },
        {
          label: "Team",
          icon: "people-outline",
          route: "/(screens)/settings/team",
        },
        {
          label: "Activity Log",
          icon: "time-outline",
          route: "/(screens)/settings/audit",
        },
      ],
    },
    {
      title: "Support & Feedback",
      items: [
        {
          label: "Help & Support",
          icon: "help-circle-outline",
          route: "/(screens)/support/help",
        },
        {
          label: "Rate Our App",
          icon: "star-outline",
          route: "/(screens)/support/rate",
        },
        {
          label: "Send Feedback",
          icon: "chatbubble-ellipses-outline",
          route: "/(screens)/support/feedback",
        },
      ],
    },
  ];
}

function SectionCard({ section }: { section: MoreSection }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{section.title}</Text>
      <View style={styles.card}>
        {section.items.map((item, index) => (
          <View key={item.label}>
            <Pressable
              style={({ pressed }) => [
                styles.item,
                pressed && !item.comingSoon && styles.itemPressed,
              ]}
              onPress={() => {
                if (item.comingSoon) return;
                if (item.onPress) {
                  item.onPress();
                  return;
                }
                if (item.route) router.push(item.route as any);
              }}
            >
              <View style={{ width: 20, alignItems: "center" }}>
                {item.iconLib === "fa5" ? (
                  <FontAwesome5
                    name={item.icon}
                    size={16}
                    color={
                      item.destructive
                        ? Colors.error
                        : item.comingSoon
                          ? Colors.placeholder
                          : Colors.black30
                    }
                  />
                ) : (
                  <Ionicons
                    name={item.icon as any}
                    size={18}
                    color={
                      item.destructive
                        ? Colors.error
                        : item.comingSoon
                          ? Colors.placeholder
                          : Colors.black30
                    }
                  />
                )}
              </View>

              <Text
                style={[
                  styles.itemLabel,
                  item.comingSoon && styles.itemLabelMuted,
                  item.destructive && styles.itemLabelDestructive,
                ]}
              >
                {item.label}
              </Text>

              {item.badge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {item.badge > 99 ? "99+" : item.badge}
                  </Text>
                </View>
              ) : null}

              {item.comingSoon ? (
                <View style={styles.comingSoonBadge}>
                  <Text style={styles.comingSoonText}>Soon</Text>
                </View>
              ) : (
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={item.destructive ? Colors.errorLight : Colors.subtle}
                />
              )}
            </Pressable>

            {index < section.items.length - 1 && (
              <View style={styles.separator} />
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

export default function MoreScreen() {
  const tabBarHeight = useTabBarHeight();
  const { data: pendingDispatches = [] } = useListDispatches("pending");
  const pendingDispatchCount = pendingDispatches.length;

  const sections = buildSections(pendingDispatchCount);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.container}>
        <TabScreenHeader title="More" />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: tabBarHeight },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {sections.map((section) => (
            <SectionCard key={section.title} section={section} />
          ))}
          <View style={{ height: 20 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 10, gap: 24 },
  section: { gap: 8 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "capitalize",
    letterSpacing: 0.5,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  itemPressed: { backgroundColor: Colors.muted },
  itemLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  itemLabelMuted: { color: Colors.placeholder },
  itemLabelDestructive: { color: Colors.error },
  separator: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginLeft: 62,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.error,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
    marginRight: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
  },
  comingSoonBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: Colors.muted,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  comingSoonText: {
    fontSize: 10,
    fontWeight: "600",
    color: Colors.placeholder,
  },
});
