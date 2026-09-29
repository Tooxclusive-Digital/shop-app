import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { usePlanFeature } from "@/features/subscriptions/hooks/use-plan-feature";
import { useNavContext } from "@/features/more/hooks/use-nav-context";
import type { PlanFeatureKey } from "@/features/subscriptions/config/plan-features.map";
import type { PluginKey } from "@/features/more/types/plugin.type";

type Props = {
  open: boolean;
  onClose: () => void;
};

type Item = {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  route: string;
  /** Not on the company's plan → not shown. One rule for "why isn't
   * this here" — a plan gate reads the same as a plugin that's off. */
  planFeature?: PlanFeatureKey;
  /** The merchant's own on/off switch — same hide-outright rule. */
  pluginKey?: PluginKey;
};

const ITEMS: Item[] = [
  { label: "Quotes", icon: "book-open", route: "/(screens)/quotes" },
  {
    label: "Invoices",
    icon: "file-text",
    route: "/(screens)/invoices",
    planFeature: "invoicing",
    pluginKey: "invoicing",
  },
  { label: "Payments Received", icon: "credit-card", route: "/(screens)/payments" },
  {
    label: "Abandoned Carts",
    icon: "shopping-cart",
    route: "/(screens)/abandoned-carts",
    planFeature: "abandonedCarts",
    pluginKey: "abandoned_carts",
  },
];

// Entry point to sales-adjacent screens — mirrors ManageBookingSheet /
// ManageProductsSheet. Quotes/Invoices/Payments/Abandoned Carts used to
// live scattered inside "More → Finance"; pulled into a hub scoped to the
// Orders tab instead, one tap away via the gear icon.
//
// No Settings row: its one setting (Enable invoicing) is really the
// same flag as the Plugins screen's "invoicing" card (settingKey:
// billing.invoicing_enabled on the backend) — one toggle, not two UIs
// for it. The Plugins screen is top-level in the drawer now.
export function ManageSalesSheet({ open, onClose }: Props) {
  // usePlanFeature reads useMySubscription internally, which is a
  // react-query hook — both calls here share one cached request.
  const invoicing = usePlanFeature("invoicing");
  const abandonedCarts = usePlanFeature("abandonedCarts");
  const planLoading = invoicing.isLoading;
  const planAccess: Partial<Record<PlanFeatureKey, boolean>> = {
    invoicing: invoicing.hasAccess,
    abandonedCarts: abandonedCarts.hasAccess,
  };

  const { data: navContext } = useNavContext();
  const plugins = navContext?.plugins;

  const visible = ITEMS.filter((item) => {
    // Neither gate hides anything while its own request is still in
    // flight — see ManageProductsSheet for the same rule.
    if (item.planFeature && !planLoading && !planAccess[item.planFeature]) {
      return false;
    }
    if (item.pluginKey && plugins && plugins[item.pluginKey] === false) {
      return false;
    }
    return true;
  });

  return (
    <SheetModal visible={open} onClose={onClose}>
      <Text style={styles.title}>Manage sales</Text>
      <View style={styles.list}>
        {visible.map((item) => (
          <Pressable
            key={item.route}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            onPress={() => {
              onClose();
              router.push(item.route as any);
            }}
          >
            <View style={styles.iconWrap}>
              <Feather name={item.icon} size={16} color={Colors.primary} />
            </View>
            <Text style={styles.rowLabel}>{item.label}</Text>
            <Feather
              name="chevron-right"
              size={16}
              color={Colors.placeholder}
            />
          </Pressable>
        ))}
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "600", color: Colors.foreground },
  list: { marginTop: 12, gap: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 10,
  },
  rowPressed: { backgroundColor: Colors.muted },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: "600", color: Colors.foreground },
});
