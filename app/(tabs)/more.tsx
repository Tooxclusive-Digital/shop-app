import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useListDispatches } from "@/features/inventory/dispatches/hooks/use-dispatches";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useContentWidth } from "@/shared/ui/content-container";

type MoreItem = {
  label: string;
  icon: string;
  route?: string;
  comingSoon?: boolean;
  /** Set at render time when the user lacks the required permission. */
  locked?: boolean;
  onPress?: () => void;
  destructive?: boolean;
  badge?: number;
  permissions?: string[];
};

type MoreSection = {
  title: string;
  items: MoreItem[];
};

function buildSections(pendingDispatchCount: number): MoreSection[] {
  return [
    {
      title: "Products",
      items: [
        {
          label: "Bundles",
          icon: "box",
          route: "/(screens)/products/bundles",
          permissions: ["products.catalog.read"],
        },
        {
          label: "Reviews",
          icon: "star",
          route: "/(screens)/reviews",
          permissions: ["reviews.read"],
        },
        {
          label: "Barcodes",
          icon: "grid",
          route: "/(screens)/products/barcodes",
          permissions: ["products.catalog.read"],
        },
      ],
    },
    {
      title: "Finance",
      items: [
        {
          label: "Abandoned Carts",
          icon: "shopping-cart",
          route: "/(screens)/abandoned-carts",
          permissions: ["orders.read"],
        },
        {
          label: "Quotes",
          icon: "book-open",
          route: "/(screens)/quotes",
          permissions: ["quotes.read"],
        },
        {
          label: "Invoices",
          icon: "file-text",
          route: "/(screens)/invoices",
          permissions: ["billing.invoices.read"],
        },
        {
          label: "Payments Received",
          icon: "credit-card",
          route: "/(screens)/payments",
          permissions: ["payments.read"],
        },
      ],
    },
    {
      title: "Inventory",
      items: [
        {
          label: "Overview",
          icon: "layers",
          route: "/(screens)/inventory",
          permissions: ["inventory.read"],
        },
        {
          label: "Stock Movements",
          icon: "repeat",
          route: "/(screens)/inventory/movements",
          permissions: ["inventory.transfers.read"],
        },
        {
          label: "Transfers",
          icon: "repeat",
          route: "/(screens)/inventory/transfers",
          permissions: ["inventory.transfers.read"],
        },
        {
          label: "Dispatches",
          icon: "truck",
          route: "/(screens)/inventory/dispatches",
          badge: pendingDispatchCount > 0 ? pendingDispatchCount : undefined,
          permissions: ["inventory.dispatches.read"],
        },
      ],
    },
    {
      title: "Analytics",
      items: [
        {
          label: "Analytics",
          icon: "bar-chart",
          route: "/(screens)/analytics",
          permissions: ["analytics.read"],
        },
      ],
    },
    {
      title: "Marketing",
      items: [
        {
          label: "Campaigns",
          icon: "radio",
          route: "/(screens)/campaigns",
          permissions: ["campaigns.read"],
        },
        {
          label: "Discounts",
          icon: "tag",
          route: "/(screens)/discounts",
          permissions: ["discounts.manage_view"],
        },
        {
          label: "Loyalty",
          icon: "gift",
          route: "/(screens)/loyalty",
          permissions: ["loyalty.read"],
        },
      ],
    },
    {
      title: "Content",
      items: [
        {
          label: "Files",
          icon: "folder",
          route: "/(screens)/files",
          permissions: ["media.upload"],
        },
        {
          label: "Blogpost",
          icon: "book-open",
          route: "/(screens)/blog",
          permissions: ["blog.posts.read"],
        },
      ],
    },
    {
      title: "Operations",
      items: [
        {
          label: "Shipping",
          icon: "truck",
          route: "/(screens)/shipping/options",
          permissions: ["shipping.zones.read"],
        },
        {
          label: "Pickup Locations",
          icon: "map-pin",
          route: "/(screens)/shipping/pickup",
          permissions: ["shipping.zones.read"],
        },
        {
          label: "Locations",
          icon: "briefcase",
          route: "/(screens)/settings/locations",
          permissions: ["locations.read"],
        },
        {
          label: "Payment Methods",
          icon: "credit-card",
          route: "/(screens)/settings/payment-methods",
          permissions: ["payments.read"],
        },
        {
          label: "Tax Settings",
          icon: "file-text",
          route: "/(screens)/settings/tax",
          permissions: ["billing.taxes.read"],
        },
      ],
    },
    {
      title: "Website",
      items: [
        {
          label: "Edit Website",
          icon: "edit-3",
          route: "/(screens)/online-store/customise",
          permissions: ["stores.update"],
        },
        {
          label: "Themes",
          icon: "layout",
          route: "/(screens)/online-store/themes",
          permissions: ["stores.read"],
        },
        {
          label: "Theme Settings",
          icon: "sliders",
          route: "/(screens)/online-store/settings",
          permissions: ["stores.update"],
        },
      ],
    },
    {
      title: "Account & Billing",
      items: [
        {
          label: "Profile",
          icon: "user",
          route: "/(screens)/settings/profile",
        },
        {
          label: "Business Details",
          icon: "briefcase",
          route: "/(screens)/settings/business",
          permissions: ["stores.read"],
        },
        {
          label: "Billing & Credits",
          icon: "credit-card",
          route: "/(screens)/billing",
          permissions: ["credits.read"],
        },
        {
          label: "Team",
          icon: "users",
          route: "/(screens)/settings/team",
          permissions: ["users.read"],
        },
        {
          label: "Activity Log",
          icon: "clock",
          route: "/(screens)/settings/audit",
          permissions: ["audit.logs.read"],
        },
        {
          label: "Delete Account",
          icon: "trash-2",
          route: "/(screens)/settings/delete-account",
          destructive: true,
        },
      ],
    },
    {
      title: "Support & Feedback",
      items: [
        {
          label: "Help & Support",
          icon: "help-circle",
          route: "/(screens)/support/help",
        },
        {
          label: "Rate Our App",
          icon: "star",
          route: "/(screens)/support/rate",
        },
        {
          label: "Send Feedback",
          icon: "message-circle",
          route: "/(screens)/support/feedback",
        },
      ],
    },
  ];
}

function filterSections(
  sections: MoreSection[],
  userPermissions: string[],
): MoreSection[] {
  // Same behavior as the admin: entries the user can't access stay visible
  // but disabled, so the app doesn't feel like features are missing.
  return sections.map((section) => ({
    ...section,
    items: section.items.map((item) => ({
      ...item,
      locked:
        !!item.permissions &&
        !item.permissions.some((p) => userPermissions.includes(p)),
    })),
  }));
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
                pressed &&
                  !item.comingSoon &&
                  !item.locked &&
                  styles.itemPressed,
              ]}
              onPress={() => {
                if (item.comingSoon || item.locked) return;
                if (item.onPress) {
                  item.onPress();
                  return;
                }
                if (item.route) router.push(item.route as any);
              }}
            >
              <View style={{ width: 20, alignItems: "center" }}>
                <Feather
                  name={item.icon as any}
                  size={19}
                  color={
                    item.destructive
                      ? Colors.error
                      : item.comingSoon || item.locked
                        ? Colors.placeholder
                        : Colors.black30
                  }
                />
              </View>

              <Text
                style={[
                  styles.itemLabel,
                  (item.comingSoon || item.locked) && styles.itemLabelMuted,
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
              ) : item.locked ? (
                <Feather name="lock" size={14} color={Colors.placeholder} />
              ) : (
                <Feather
                  name="chevron-right"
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
  const contentWidth = useContentWidth();
  const { permissions } = useAuthPermissions();
  const { data: pendingDispatches = [] } = useListDispatches("pending");
  const pendingDispatchCount = pendingDispatches.length;

  const sections = filterSections(
    buildSections(pendingDispatchCount),
    permissions,
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>More</Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: tabBarHeight },
            contentWidth,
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
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  headerTitle: { fontSize: 22, fontWeight: "700", color: Colors.foreground },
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
