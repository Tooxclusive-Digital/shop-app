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
  // Opens straight into a tabbed screen that has Colours as its second
  // tab (see CatalogSetupScreen) — mirrors admin's single "Collections &
  // Colours" nav row, so there's no separate Colours row here any more.
  // Labelled to say both, since the row itself only shows one icon and
  // "Collections" alone wouldn't tell anyone Colours lives here too.
  {
    label: "Collections & Colours",
    icon: "folder",
    route: "/(screens)/collections",
  },
  {
    label: "Bundles",
    icon: "box",
    route: "/(screens)/products/bundles",
    planFeature: "bundles",
    pluginKey: "bundles",
  },
  {
    label: "Barcodes",
    icon: "grid",
    route: "/(screens)/products/barcodes",
    planFeature: "barcodes",
    pluginKey: "barcodes",
  },
  {
    label: "Reviews",
    icon: "star",
    route: "/(screens)/reviews",
    planFeature: "productReviews",
  },
];

// Entry point to product-adjacent management screens — mirrors booking's
// ManageBookingSheet gear menu. Products already gets its own tab (unlike
// booking, which reuses this pattern because it has no tab of its own), so
// this exists purely to pull Collections/Bundles/Barcodes/Reviews out of
// the generic "More" list into a one-tap hub scoped to Products, rather
// than to save a tab slot. Inventory (stock/transfers/dispatches) stays in
// More — it's a separate operational workflow, not a catalog sub-task, and
// folding it in here made the sheet too long.
export function ManageProductsSheet({ open, onClose }: Props) {
  // usePlanFeature reads useMySubscription internally, which is a
  // react-query hook — three calls here share one cached request, not
  // three separate network round-trips.
  const bundles = usePlanFeature("bundles");
  const barcodes = usePlanFeature("barcodes");
  const reviews = usePlanFeature("productReviews");
  // All three share one underlying useMySubscription query, so any of
  // them reflects the real loading state.
  const planLoading = bundles.isLoading;
  const planAccess: Partial<Record<PlanFeatureKey, boolean>> = {
    bundles: bundles.hasAccess,
    barcodes: barcodes.hasAccess,
    productReviews: reviews.hasAccess,
  };

  const { data: navContext } = useNavContext();
  const plugins = navContext?.plugins;

  const visible = ITEMS.filter((item) => {
    // Neither gate hides anything while its own request is still in
    // flight — hasAccess defaults to false before useMySubscription
    // resolves, and plugins is undefined before useNavContext resolves,
    // so both default to "keep it" rather than flashing rows away and
    // back as each request settles.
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
      <Text style={styles.title}>Manage catalog</Text>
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
