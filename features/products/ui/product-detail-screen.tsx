import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  RefreshControl,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCallback, useState } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { TopCropImage } from "@/shared/ui/top-crop-image";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { useOneLocation } from "@/shared/hooks/use-one-location";
import { useNavContext } from "@/features/more/hooks/use-nav-context";
import { shownSku } from "../lib/generated-sku";
import {
  useGetProduct,
  useDeleteProduct,
  useUpdateProductChannels,
} from "../hooks/use-products";
import { SkeletonDetailCard, SkeletonProfileCard } from "@/shared/ui/skeleton";
import { STATUS_LABEL } from "../types/product.type";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";
import { BackBar } from "@/shared/ui/back-bar";
import { BottomActionBar } from "@/shared/ui/bottom-action-bar";
import { SectionHeading } from "@/shared/ui/section-heading";
import { KeyValueRow } from "@/shared/ui/key-value-row";
import { SwitchRow } from "@/shared/ui/switch-row";
import { StatStrip } from "@/shared/ui/stat-strip";
import { StatusDot } from "@/shared/ui/status-dot";
import {
  ActionMenuSheet,
  type ActionMenuItem,
} from "@/shared/ui/action-menu-sheet";
import { useGetInventoryOverview } from "@/features/inventory/core/hooks/use-inventory";

const STATUS_COLOR: Record<string, string> = {
  active: Colors.success,
  draft: Colors.cancelledText,
  archived: Colors.placeholder,
};

type Props = { productId: string };

/**
 * A product, read first (redesign, 2026-11-06): its photo, name, SKU and
 * status, price and stock side by side, where it's sold (switches that
 * save straight away), and its details as rows. Edit product is the
 * bottom bar's button; variants, specifications and Delete are in ⋯.
 */
export function ProductDetailScreen({ productId }: Props) {
  const contentWidth = useContentWidth();
  const { money } = useFormatMoney();
  const { data: product, isLoading, refetch } = useGetProduct(productId);
  const deleteMutation = useDeleteProduct();
  const { permissions } = useAuthPermissions();
  const { canUpdate, canDelete } = useProductPermissions(permissions);
  const { activeStoreId, currentLocation } = useStoreScope();
  // One location in the business: no "At Warehouse", and "None yet" for
  // stock never held, since "Not stocked" only means something beside
  // other locations (docs/simple-by-default).
  const oneLocation = useOneLocation();
  const here = oneLocation ? undefined : currentLocation;
  // Point of sale only once the business sells at a till (web till or POS
  // app): until then it's a switch for something they don't use. An older
  // backend that doesn't say counts as yes.
  const { data: navContext } = useNavContext();
  const sellsAtTill = navContext?.capabilities.hasPosSales !== false;
  // Stock where the person is working, from the stock overview (the
  // product's own stock figure takes whichever location's row comes
  // first). Found by name, then narrowed to this product's variants.
  const { data: stockRows = [], isLoading: stockLoading } =
    useGetInventoryOverview(
      product && activeStoreId
        ? {
            storeId: activeStoreId,
            locationId: currentLocation?.id,
            search: product.name,
            limit: 100,
          }
        : null,
    );
  const channelsMutation = useUpdateProductChannels(productId);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleDelete = () => {
    const remove = async () => {
      await deleteMutation.mutateAsync(productId);
      router.back();
    };
    const message = `Delete "${product?.name}"? This cannot be undone.`;
    if (Platform.OS === "web") {
      if (window.confirm(message)) remove();
      return;
    }
    Alert.alert("Delete product", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: remove },
    ]);
  };

  const channels = product?.channels ?? ["storefront", "pos"];
  const toggleChannel = (channel: "storefront" | "pos", enabled: boolean) => {
    if (!product || !activeStoreId) return;
    const next = enabled
      ? [...new Set([...channels, channel])]
      : channels.filter((c) => c !== channel);
    channelsMutation.mutate({
      storeId: activeStoreId,
      name: product.name,
      channels: next as ("storefront" | "pos")[],
    });
  };

  if (isLoading || !product) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={[styles.contentColumn, contentWidth]}>
          <BackBar />
          {isLoading ? (
            <KeyboardAwareScrollView contentContainerStyle={styles.content}>
              <SkeletonProfileCard />
              <SkeletonDetailCard rows={4} />
            </KeyboardAwareScrollView>
          ) : (
            <View style={styles.centered}>
              <Feather name="box" size={48} color={Colors.border} />
              <Text style={styles.emptyTitle}>Product not found</Text>
              <Pressable style={styles.backBtn} onPress={() => router.back()}>
                <Text style={styles.backBtnText}>Go back</Text>
              </Pressable>
            </View>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const isSimple = product.productType === "simple";
  // The cover is a photo: the gallery's video (always last) can't show
  // as an image.
  const photos = (product.images ?? []).filter(
    (i: { mimeType?: string | null }) => !i.mimeType?.startsWith("video/"),
  );
  const imageUrl =
    photos[product.defaultImageIndex ?? 0]?.url ??
    photos[0]?.url ??
    product.imageUrl;
  const editProduct = () =>
    router.push(`/(screens)/products/${productId}/edit` as any);
  const openVariants = () =>
    router.push(`/(screens)/products/${productId}/variants` as any);

  const menuItems: ActionMenuItem[] = [];
  if (!isSimple && canUpdate) {
    menuItems.push({
      label: "Options and variants",
      icon: "git-branch",
      onPress: openVariants,
    });
  }
  if (canUpdate) {
    menuItems.push({
      label: "Specifications",
      icon: "list",
      onPress: () =>
        router.push(`/(screens)/products/${productId}/specs` as any),
    });
  }
  if (canDelete) {
    menuItems.push({
      label: "Delete product",
      icon: "trash-2",
      destructive: true,
      disabled: deleteMutation.isPending,
      onPress: handleDelete,
    });
  }

  const price = product.salePrice ?? product.regularPrice;
  const mine = stockRows.filter((r) => r.productId === product.id);
  const stockHere = mine.reduce((sum, r) => sum + Number(r.inStock ?? 0), 0);
  // Never held here at all: "Not stocked", not a sold-out 0.
  const notStockedHere = mine.length > 0 && mine.every((r) => r.notStocked);
  const stats = [
    ...(isSimple && price != null
      ? [{ label: "Price", value: money(price) }]
      : []),
    ...(!stockLoading && mine.length > 0
      ? [
          {
            label: notStockedHere
              ? here
                ? `At ${here.name}`
                : "Stock"
              : here
                ? `In stock at ${here.name}`
                : "In stock",
            value: notStockedHere
              ? oneLocation
                ? "None yet"
                : "Not stocked"
              : String(stockHere),
          },
        ]
      : []),
  ];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={[styles.contentColumn, contentWidth]}>
        <BackBar
          onMore={menuItems.length ? () => setMoreMenuOpen(true) : undefined}
        />

        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
        >
          {imageUrl ? (
            <TopCropImage
              source={{ uri: imageUrl }}
              height={220}
              borderRadius={14}
            />
          ) : canUpdate ? (
            <Pressable
              style={({ pressed }) => [
                styles.noPhoto,
                pressed && styles.pressed,
              ]}
              onPress={editProduct}
              accessibilityRole="button"
            >
              <Feather name="image" size={28} color={Colors.placeholder} />
              <Text style={styles.addPhotos}>Add photos</Text>
            </Pressable>
          ) : null}

          <View style={styles.titleBlock}>
            <Text style={styles.title} accessibilityRole="header">
              {product.name}
            </Text>
            <View style={styles.subRow}>
              {/* Only a SKU they typed, not one the system made up. */}
              {shownSku(product.sku, productId) ? (
                <Text style={styles.sub}>SKU {product.sku}</Text>
              ) : null}
              <StatusDot
                label={STATUS_LABEL[product.status] ?? product.status}
                color={STATUS_COLOR[product.status] ?? Colors.placeholder}
              />
            </View>
          </View>

          {stats.length > 0 && <StatStrip items={stats} />}

          <View style={styles.section}>
            <SectionHeading title="Sold on" />
            <View>
              <SwitchRow
                label="Online store"
                value={channels.includes("storefront")}
                onValueChange={(v) => toggleChannel("storefront", v)}
                disabled={!canUpdate || channelsMutation.isPending}
                last={!sellsAtTill}
              />
              {sellsAtTill && (
                <SwitchRow
                  label="Point of sale"
                  value={channels.includes("pos")}
                  onValueChange={(v) => toggleChannel("pos", v)}
                  disabled={!canUpdate || channelsMutation.isPending}
                  last
                />
              )}
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeading title="Details" />
            <View>
              <KeyValueRow
                label="Type"
                value={isSimple ? "Simple" : "With variants"}
                onPress={!isSimple && canUpdate ? openVariants : undefined}
                accessibilityLabel="Options and variants"
              />
              {isSimple && product.salePrice && product.regularPrice ? (
                <KeyValueRow
                  label="Regular price"
                  value={money(product.regularPrice)}
                />
              ) : null}
              {/* A minimum order is for wholesale; 1 says nothing. */}
              {Number(product.moq) > 1 ? (
                <KeyValueRow
                  label="Minimum order"
                  value={String(product.moq)}
                />
              ) : null}
              <KeyValueRow
                label="SEO title"
                value={product.seoTitle || "—"}
                last
              />
            </View>
          </View>
        </KeyboardAwareScrollView>

        {canUpdate && (
          <BottomActionBar
            primary={{ label: "Edit product", onPress: editProduct }}
            secondary={
              !isSimple
                ? { label: "Variants", onPress: openVariants }
                : undefined
            }
          />
        )}

        <ActionMenuSheet
          open={moreMenuOpen}
          onClose={() => setMoreMenuOpen(false)}
          title={product.name}
          items={menuItems}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 32, gap: 22 },
  pressed: { opacity: 0.6 },
  noPhoto: {
    height: 160,
    borderRadius: 14,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  addPhotos: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  titleBlock: { gap: 6 },
  title: {
    fontSize: 20,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: Colors.foreground,
  },
  subRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  sub: { fontSize: 13, color: Colors.foregroundMuted },
  section: { gap: 4 },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  backBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  backBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
});
