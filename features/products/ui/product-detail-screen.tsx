import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCallback } from "react";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useAuthPermissions } from "@/shared/hooks/use-auth-permissions";
import { useProductPermissions } from "../hooks/use-product-permissions";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { TopCropImage } from "@/shared/ui/top-crop-image";
import {
  useGetProduct,
  useDeleteProduct,
  useUpdateProductStatus,
} from "../hooks/use-products";
import { SkeletonDetailCard, SkeletonProfileCard } from "@/shared/ui/skeleton";
import { STATUS_LABEL } from "../types/product.type";
import type { ProductStatus } from "../types/product.type";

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

const STATUS_OPTIONS: { value: ProductStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "active", label: "Published" },
  { value: "archived", label: "Archived" },
];

type Props = { productId: string };

export function ProductDetailScreen({ productId }: Props) {
  const contentWidth = useContentWidth();
  const { data: product, isLoading, refetch } = useGetProduct(productId);
  const deleteMutation = useDeleteProduct();
  const { permissions } = useAuthPermissions();
  const { canUpdate, canDelete } = useProductPermissions(permissions);
  const statusMutation = useUpdateProductStatus(productId);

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

  const handleStatusChange = (newStatus: ProductStatus) => {
    if (newStatus === product?.status) return;
    Alert.alert(
      "Change status",
      `Set product to "${STATUS_LABEL[newStatus]}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: () => statusMutation.mutate(newStatus),
        },
      ],
    );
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

          <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
            <SkeletonProfileCard />
            <SkeletonDetailCard rows={4} />
            <SkeletonDetailCard rows={3} />
          </ScrollView>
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

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: Colors.background }}
      edges={["top"]}
    >
      <HeaderWash />
      <WashHeader
        title={product.name}
        right={
          <Pressable
            style={styles.roundBackBtn}
            onPress={() =>
              Alert.alert(product.name, "Choose an action", [
                ...(canUpdate
                  ? [
                      {
                        text: "Edit Product",
                        onPress: () =>
                          router.push(
                            `/(screens)/products/${productId}/edit` as any,
                          ),
                      },
                    ]
                  : []),
                ...(!isSimple && canUpdate
                  ? [
                      {
                        text: "Options & Variants",
                        onPress: () =>
                          router.push(
                            `/(screens)/products/${productId}/variants` as any,
                          ),
                      },
                    ]
                  : []),
                ...(canDelete
                  ? [
                      {
                        text: "Delete Product",
                        style: "destructive" as const,
                        onPress: handleDelete,
                      },
                    ]
                  : []),
                { text: "Cancel", style: "cancel" as const },
              ])
            }
          >
            <Feather
              name="more-horizontal"
              size={20}
              color={Colors.foreground}
            />
          </Pressable>
        }
      />

      <ScrollView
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

        {/* Status quick change */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Status</Text>
          <View style={styles.statusRow}>
            {STATUS_OPTIONS.map((s) => {
              const isActive = product.status === s.value;
              return (
                <Pressable
                  key={s.value}
                  style={[styles.statusBtn, isActive && styles.statusBtnActive]}
                  onPress={() => handleStatusChange(s.value)}
                  disabled={statusMutation.isPending}
                >
                  {statusMutation.isPending && !isActive ? null : (
                    <Text
                      style={[
                        styles.statusBtnText,
                        isActive && styles.statusBtnTextActive,
                      ]}
                    >
                      {s.label}
                    </Text>
                  )}
                </Pressable>
              );
            })}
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
                  value={`₦${Number(product.regularPrice).toLocaleString()}`}
                />
                <View style={styles.divider} />
              </>
            ) : null}
            {product.salePrice ? (
              <>
                <InfoRow
                  label="Sale Price"
                  value={`₦${Number(product.salePrice).toLocaleString()}`}
                />
                <View style={styles.divider} />
              </>
            ) : null}
            {product.stockQuantity != null ? (
              <>
                <InfoRow label="Stock" value={String(product.stockQuantity)} />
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
                router.push(`/(screens)/products/${productId}/variants` as any)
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
      </ScrollView>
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
  emptyTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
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
    fontSize: 13,
    fontWeight: "700",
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
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
    flex: 1,
    textAlign: "right",
  },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  statusRow: { flexDirection: "row", gap: 8 },
  statusBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  statusBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  statusBtnText: { fontSize: 12, fontWeight: "600", color: Colors.foreground },
  statusBtnTextActive: { fontWeight: "700", color: "#ffffff" },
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
