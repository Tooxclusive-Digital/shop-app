import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCallback, useState } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { TopCropImage } from "@/shared/ui/top-crop-image";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useGetProduct,
  useDeleteProduct,
  useUpdateProductChannels,
} from "../hooks/use-products";
import { SkeletonDetailCard, SkeletonProfileCard } from "@/shared/ui/skeleton";
import { STATUS_LABEL } from "../types/product.type";
import { useFormatMoney } from "@/shared/hooks/use-format-money";
import { Toggle } from "@/shared/ui/toggle";
import { ProductActionsMenuSheet } from "./product-actions-menu-sheet";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

type Props = { productId: string };

export function ProductDetailScreen({ productId }: Props) {
  const contentWidth = useContentWidth();
  const { money } = useFormatMoney();
  const { data: product, isLoading, refetch } = useGetProduct(productId);
  const deleteMutation = useDeleteProduct();
  const { permissions } = useAuthPermissions();
  const { canUpdate, canDelete } = useProductPermissions(permissions);
  const { activeStoreId } = useStoreScope();
  const channelsMutation = useUpdateProductChannels(productId);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleDelete = () => {
    Alert.alert(
      "Delete product",
      `Delete "${product?.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteMutation.mutateAsync(productId);
            router.back();
          },
        },
      ],
    );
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

  if (isLoading) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: Colors.background }}
        edges={["top"]}
      >
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader title="" />

          <KeyboardAwareScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
            <SkeletonProfileCard />
            <SkeletonDetailCard rows={4} />
            <SkeletonDetailCard rows={3} />
          </KeyboardAwareScrollView>
        </View>
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: Colors.background }}
        edges={["top"]}
      >
        <HeaderWash />
        <WashHeader title="" />
        <View style={styles.centered}>
          <Feather name="box" size={48} color={Colors.border} />
          <Text style={styles.emptyTitle}>Product not found</Text>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isSimple = product.productType === "simple";
  const imageUrl =
    product.images?.[product.defaultImageIndex ?? 0]?.url ?? product.imageUrl;

  const moreMenuItems: {
    label: string;
    icon: keyof typeof Feather.glyphMap;
    destructive?: boolean;
    onPress: () => void;
  }[] = [];
  if (canUpdate) {
    moreMenuItems.push({
      label: "Edit Product",
      icon: "edit-2",
      onPress: () => router.push(`/(screens)/products/${productId}/edit` as any),
    });
  }
  if (!isSimple && canUpdate) {
    moreMenuItems.push({
      label: "Options & Variants",
      icon: "git-branch",
      onPress: () =>
        router.push(`/(screens)/products/${productId}/variants` as any),
    });
  }
  if (canUpdate) {
    moreMenuItems.push({
      label: "Specifications",
      icon: "list",
      onPress: () =>
        router.push(`/(screens)/products/${productId}/specs` as any),
    });
  }
  if (canDelete) {
    moreMenuItems.push({
      label: "Delete Product",
      icon: "trash-2",
      destructive: true,
      onPress: handleDelete,
    });
  }

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: Colors.background }}
      edges={["top"]}
    >
      <HeaderWash />
      {/* Capped column: title bar + cover image + content share one width;
          wash stays full-bleed. */}
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title={product.name}
          right={
            <Pressable
              style={styles.roundBackBtn}
              onPress={() => setMoreMenuOpen(true)}
            >
              <Feather
                name="more-horizontal"
                size={20}
                color={Colors.foreground}
              />
            </Pressable>
          }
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
          {/* Cover image */}
          {imageUrl ? (
            <TopCropImage
              source={{ uri: imageUrl }}
              height={220}
              borderRadius={12}
            />
          ) : null}

          {/* Sales channels — status is edited from the Edit screen now,
            alongside the rest of the product's fields. */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sales Channels</Text>
            <Text style={styles.cardHint}>
              Where this product is sellable. Turn a channel off to hide it
              there without affecting other channels.
            </Text>
            <View style={styles.channelRow}>
              <Text style={styles.channelLabel}>Online store</Text>
              <Toggle
                value={channels.includes("storefront")}
                onValueChange={(v) => toggleChannel("storefront", v)}
                disabled={channelsMutation.isPending}
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.channelRow}>
              <Text style={styles.channelLabel}>POS</Text>
              <Toggle
                value={channels.includes("pos")}
                onValueChange={(v) => toggleChannel("pos", v)}
                disabled={channelsMutation.isPending}
              />
            </View>
          </View>

          {/* Details */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Details</Text>
            <InfoRow label="Type" value={isSimple ? "Simple" : "Variable"} />
            <View style={styles.divider} />
            <InfoRow
              label="Status"
              value={STATUS_LABEL[product.status] ?? product.status}
            />
            {product.moq ? (
              <>
                <View style={styles.divider} />
                <InfoRow label="MOQ" value={String(product.moq)} />
              </>
            ) : null}
            {product.seoTitle ? (
              <>
                <View style={styles.divider} />
                <InfoRow label="SEO Title" value={product.seoTitle} />
              </>
            ) : null}
          </View>

          {/* Simple product details */}
          {isSimple && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Pricing & Inventory</Text>
              {product.regularPrice ? (
                <>
                  <InfoRow
                    label="Regular Price"
                    value={money(product.regularPrice)}
                  />
                  <View style={styles.divider} />
                </>
              ) : null}
              {product.salePrice ? (
                <>
                  <InfoRow
                    label="Sale Price"
                    value={money(product.salePrice)}
                  />
                  <View style={styles.divider} />
                </>
              ) : null}
              {product.stockQuantity != null ? (
                <>
                  <InfoRow
                    label="Stock"
                    value={String(product.stockQuantity)}
                  />
                  <View style={styles.divider} />
                </>
              ) : null}
              {product.sku ? <InfoRow label="SKU" value={product.sku} /> : null}
            </View>
          )}

          {/* Action buttons — Edit and Delete sit side by side. Labels are
            short so a variable product (Edit + Variants + Delete) still fits
            three across without truncating. */}
          <View style={styles.actions}>
            {canUpdate && (
              <Pressable
                style={({ pressed }) => [
                  styles.editBtn,
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() =>
                  router.push(`/(screens)/products/${productId}/edit` as any)
                }
              >
                <Feather name="edit-2" size={18} color="#fff" />
                <Text style={styles.editBtnText}>Edit</Text>
              </Pressable>
            )}

            {!isSimple && canUpdate && (
              <Pressable
                style={({ pressed }) => [
                  styles.variantsBtn,
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() =>
                  router.push(
                    `/(screens)/products/${productId}/variants` as any,
                  )
                }
              >
                <Feather name="git-branch" size={18} color={Colors.primary} />
                <Text style={styles.variantsBtnText}>Variants</Text>
              </Pressable>
            )}

            {canDelete && (
              <Pressable
                style={({ pressed }) => [
                  styles.deleteBtn,
                  pressed && { opacity: 0.8 },
                ]}
                onPress={handleDelete}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? (
                  <ActivityIndicator size="small" color={Colors.error} />
                ) : (
                  <Feather name="trash-2" size={18} color={Colors.error} />
                )}
                <Text style={styles.deleteBtnText}>Delete</Text>
              </Pressable>
            )}
          </View>

          <View style={{ height: 40 }} />
        </KeyboardAwareScrollView>

        <ProductActionsMenuSheet
          open={moreMenuOpen}
          onClose={() => setMoreMenuOpen(false)}
          title={product.name}
          items={moreMenuItems}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  scroll: { flex: 1 },
  content: { padding: 12, gap: 12 },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  backBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  backBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 2,
  },
  infoLabel: { fontSize: 13, color: Colors.placeholder },
  infoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    flex: 1,
    textAlign: "right",
  },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  cardHint: {
    fontSize: 12,
    color: Colors.placeholder,
    lineHeight: 17,
    marginTop: -4,
  },
  channelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  channelLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  roundBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  actions: { flexDirection: "row", gap: 10 },
  editBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 13,
  },
  editBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  variantsBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  variantsBtnText: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  deleteBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: Colors.errorLight ?? "#fff1f1",
    borderRadius: 10,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: Colors.error,
  },
  deleteBtnText: { fontSize: 14, fontWeight: "600", color: Colors.error },
});
