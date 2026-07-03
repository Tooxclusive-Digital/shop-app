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
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { ScreenHeader } from "@/shared/ui/screen-header";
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
      <Text style={styles.infoValue} numberOfLines={2}>{value}</Text>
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
  const { data: product, isLoading, refetch } = useGetProduct(productId);
  const deleteMutation = useDeleteProduct();
  const statusMutation = useUpdateProductStatus(productId);

  const onRefresh = useCallback(() => { refetch(); }, [refetch]);

  const handleDelete = () => {
    Alert.alert("Delete product", `Delete "${product?.name}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteMutation.mutateAsync(productId);
          router.back();
        },
      },
    ]);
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
      <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }} edges={["top"]}>
        <ScreenHeader title="" />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
          <SkeletonProfileCard />
          <SkeletonDetailCard rows={4} />
          <SkeletonDetailCard rows={3} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }} edges={["top"]}>
        <ScreenHeader title="" />
        <View style={styles.centered}>
          <Ionicons name="cube-outline" size={48} color={Colors.border} />
          <Text style={styles.emptyTitle}>Product not found</Text>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isSimple = product.productType === "simple";
  const imageUrl = (product.images?.[product.defaultImageIndex ?? 0]?.url) ?? product.imageUrl;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }} edges={["top"]}>
      <ScreenHeader
        title={product.name}
        actionIcon="ellipsis-horizontal"
        onAction={() =>
          Alert.alert(product.name, "Choose an action", [
            { text: "Edit Product", onPress: () => router.push(`/(screens)/products/${productId}/edit` as any) },
            ...(!isSimple ? [{ text: "Options & Variants", onPress: () => router.push(`/(screens)/products/${productId}/variants` as any) }] : []),
            { text: "Delete Product", style: "destructive" as const, onPress: handleDelete },
            { text: "Cancel", style: "cancel" as const },
          ])
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {/* Cover image */}
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.coverImage} resizeMode="cover" />
        ) : null}

        {/* Status quick change */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Status</Text>
          <View style={styles.statusRow}>
            {STATUS_OPTIONS.map((s) => (
              <Pressable
                key={s.value}
                style={[
                  styles.statusBtn,
                  product.status === s.value && styles.statusBtnActive,
                ]}
                onPress={() => handleStatusChange(s.value)}
                disabled={statusMutation.isPending}
              >
                {statusMutation.isPending && product.status !== s.value ? null : (
                  <Text style={[
                    styles.statusBtnText,
                    product.status === s.value && styles.statusBtnTextActive,
                  ]}>
                    {s.label}
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        </View>

        {/* Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Details</Text>
          <InfoRow label="Type" value={isSimple ? "Simple" : "Variable"} />
          <View style={styles.divider} />
          <InfoRow label="Status" value={STATUS_LABEL[product.status] ?? product.status} />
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
                <InfoRow label="Regular Price" value={`₦${Number(product.regularPrice).toLocaleString()}`} />
                <View style={styles.divider} />
              </>
            ) : null}
            {product.salePrice ? (
              <>
                <InfoRow label="Sale Price" value={`₦${Number(product.salePrice).toLocaleString()}`} />
                <View style={styles.divider} />
              </>
            ) : null}
            {product.stockQuantity != null ? (
              <>
                <InfoRow label="Stock" value={String(product.stockQuantity)} />
                <View style={styles.divider} />
              </>
            ) : null}
            {product.sku ? (
              <InfoRow label="SKU" value={product.sku} />
            ) : null}
          </View>
        )}

        {/* Action buttons */}
        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [styles.editBtn, pressed && { opacity: 0.8 }]}
            onPress={() => router.push(`/(screens)/products/${productId}/edit` as any)}
          >
            <Ionicons name="create-outline" size={18} color="#fff" />
            <Text style={styles.editBtnText}>Edit Product</Text>
          </Pressable>

          {!isSimple && (
            <Pressable
              style={({ pressed }) => [styles.variantsBtn, pressed && { opacity: 0.8 }]}
              onPress={() => router.push(`/(screens)/products/${productId}/variants` as any)}
            >
              <Ionicons name="git-branch-outline" size={18} color={Colors.primary} />
              <Text style={styles.variantsBtnText}>Variants</Text>
            </Pressable>
          )}
        </View>

        <Pressable
          style={({ pressed }) => [styles.deleteBtn, pressed && { opacity: 0.8 }]}
          onPress={handleDelete}
          disabled={deleteMutation.isPending}
        >
          {deleteMutation.isPending ? (
            <ActivityIndicator size="small" color={Colors.error} />
          ) : (
            <Ionicons name="trash-outline" size={18} color={Colors.error} />
          )}
          <Text style={styles.deleteBtnText}>Delete Product</Text>
        </Pressable>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 12, gap: 12 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: Colors.foreground },
  backBtn: { paddingHorizontal: 20, paddingVertical: 10, backgroundColor: Colors.primary, borderRadius: 12 },
  backBtnText: { fontSize: 14, fontWeight: "600", color: "#fff" },
  coverImage: {
    width: "100%",
    height: 220,
    borderRadius: 12,
    backgroundColor: Colors.muted,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 8,
  },
  cardTitle: { fontSize: 13, fontWeight: "700", color: Colors.foreground, marginBottom: 4 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 2 },
  infoLabel: { fontSize: 13, color: Colors.placeholder },
  infoValue: { fontSize: 13, fontWeight: "600", color: Colors.foreground, flex: 1, textAlign: "right" },
  divider: { height: 1, backgroundColor: Colors.borderFaint },
  statusRow: { flexDirection: "row", gap: 8 },
  statusBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  statusBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  statusBtnText: { fontSize: 11, fontWeight: "600", color: Colors.placeholder },
  statusBtnTextActive: { color: Colors.primary },
  actions: { flexDirection: "row", gap: 10 },
  editBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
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
    gap: 8,
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  variantsBtnText: { fontSize: 14, fontWeight: "600", color: Colors.primary },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.errorLight ?? "#fff1f1",
    borderRadius: 10,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: Colors.error,
  },
  deleteBtnText: { fontSize: 14, fontWeight: "600", color: Colors.error },
});
